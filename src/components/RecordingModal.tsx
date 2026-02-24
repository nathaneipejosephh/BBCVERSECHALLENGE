'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Volume2, Check, AlertCircle } from 'lucide-react'
import type { Member, VerseReference, BibleVersion, RecordingSession } from '@/types'
import { useApp } from '@/lib/store'
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition'
import { verifyRecitation } from '@/lib/verification'
import { VersionPicker } from '@/components/VersionPicker'
import { v4 as uuidv4 } from 'uuid'

type Phase = 'setup' | 'recording' | 'results'

interface RecordingModalProps {
  isOpen: boolean
  onClose: () => void
  member: Member | null
  verse: VerseReference | null
}

export function RecordingModal({ isOpen, onClose, member, verse }: RecordingModalProps) {
  const { addRecord } = useApp()
  const [phase, setPhase] = useState<Phase>('setup')
  const [selectedVersion, setSelectedVersion] = useState<BibleVersion>('KJV')
  const [startTime, setStartTime] = useState<number | null>(null)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [result, setResult] = useState<{
    score: number
    passed: boolean
    normalizedSpoken: string
    normalizedMaster: string
    distance: number
  } | null>(null)

  const { transcript, isListening, startListening, stopListening, resetTranscript, error } =
    useSpeechRecognition()

  const masterText = verse?.versions[selectedVersion] || ''

  useEffect(() => {
    if (!isOpen) {
      resetTranscript()
      setPhase('setup')
      setResult(null)
      setStartTime(null)
      setElapsedTime(0)
    }
  }, [isOpen, resetTranscript])

  useEffect(() => {
    if (!isListening || !startTime) return

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000))
    }, 100)

    return () => clearInterval(interval)
  }, [isListening, startTime])

  const handleStartRecording = () => {
    resetTranscript()
    setPhase('recording')
    setStartTime(Date.now())
    setElapsedTime(0)
    startListening()
  }

  const handleStopRecording = () => {
    stopListening()
    const verificationResult = verifyRecitation(transcript, masterText)
    setResult(verificationResult)
    setPhase('results')
  }

  const handleConfirmAndSave = () => {
    if (!member || !verse || !result) return

    const session: RecordingSession = {
      id: uuidv4(),
      memberId: member.id,
      verseId: verse.id,
      versionUsed: selectedVersion,
      accuracyScore: result.score,
      spokenText: transcript,
      masterText: masterText,
      date: new Date().toISOString(),
      status: result.passed ? 'passed' : 'failed',
    }

    addRecord(session)
    onClose()
  }

  const handleRecordAgain = () => {
    setPhase('setup')
    setResult(null)
    resetTranscript()
    setStartTime(null)
    setElapsedTime(0)
  }

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const renderWordDiff = () => {
    if (!result) return null

    const spokenWords = result.normalizedSpoken.split(/\s+/)
    const masterWords = result.normalizedMaster.split(/\s+/)
    const maxLength = Math.max(spokenWords.length, masterWords.length)

    return (
      <div className="space-y-2">
        <div className="flex gap-4">
          <div className="flex-1">
            <p className="text-xs font-medium text-slate-600 mb-2">Expected</p>
            <div className="flex flex-wrap gap-1">
              {masterWords.map((word, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 rounded text-xs font-medium bg-emerald-100 text-emerald-700"
                >
                  {word}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <p className="text-xs font-medium text-slate-600 mb-2">Your Recitation</p>
            <div className="flex flex-wrap gap-1">
              {spokenWords.map((word, idx) => {
                const isMatched = idx < masterWords.length && word === masterWords[idx]
                return (
                  <span
                    key={idx}
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      isMatched ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {word}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderPhaseContent = () => {
    switch (phase) {
      case 'setup':
        return (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-xs text-slate-600 font-medium mb-1">Member</p>
                <p className="text-sm font-semibold text-slate-900">{member?.name || '-'}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-xs text-slate-600 font-medium mb-1">Verse</p>
                <p className="text-sm font-semibold text-slate-900">{verse?.reference || '-'}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2">
                Bible Version
              </label>
              <VersionPicker
                value={selectedVersion.toLowerCase()}
                onChange={(v) => setSelectedVersion(v.toUpperCase() as BibleVersion)}
              />
            </div>

            <div className="p-4 bg-slate-50 rounded-lg max-h-48 overflow-y-auto">
              <p className="text-xs text-slate-600 font-medium mb-2">Master Text</p>
              <p className="text-sm leading-relaxed text-slate-700">{masterText}</p>
            </div>

            <button
              onClick={handleStartRecording}
              className="w-full py-3 bg-emerald-500 text-white font-semibold rounded-lg hover:bg-emerald-600 transition-colors"
            >
              Start Recording
            </button>
          </motion.div>
        )

      case 'recording':
        return (
          <motion.div
            key="recording"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-center">
              <div className="flex gap-1">
                {[...Array(4)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="audio-bar w-1 bg-emerald-500 rounded"
                    animate={{
                      height: isListening ? ['8px', '24px', '16px', '20px'] : '8px',
                    }}
                    transition={{
                      duration: 0.4,
                      delay: i * 0.1,
                      repeat: isListening ? Infinity : 0,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="text-center">
              <p className="text-2xl font-bold text-emerald-600">{formatTime(elapsedTime)}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg max-h-32 overflow-y-auto min-h-24 flex items-center">
              <p className="text-sm leading-relaxed text-slate-700">
                {transcript || (
                  <span className="text-slate-400 italic">Listening for your voice...</span>
                )}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg max-h-32 overflow-y-auto">
              <p className="text-xs text-slate-600 font-medium mb-2">Master Text Reference</p>
              <p className="text-sm leading-relaxed text-slate-700">{masterText}</p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-700">{error}</p>
              </div>
            )}

            <button
              onClick={handleStopRecording}
              className="w-full py-3 bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 transition-colors"
            >
              Stop Recording
            </button>
          </motion.div>
        )

      case 'results':
        return (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="flex justify-center">
              <div className="relative w-32 h-32">
                <svg className="w-full h-full" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="8"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke={result?.passed ? '#10b981' : '#f87171'}
                    strokeWidth="8"
                    strokeDasharray={`${(result?.score || 0) * 3.4} ${339.3}`}
                    transform="rotate(-90 60 60)"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-3xl font-bold text-slate-900">
                    {Math.round((result?.score || 0) * 100)}%
                  </span>
                  <span className="text-xs text-slate-600 font-medium">accuracy</span>
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <div
                className={`px-4 py-2 rounded-full flex items-center gap-2 ${
                  result?.passed
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {result?.passed ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span className="font-semibold text-sm">Passed</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4" />
                    <span className="font-semibold text-sm">Try Again</span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">{renderWordDiff()}</div>

            <div className="flex gap-3">
              <button
                onClick={handleRecordAgain}
                className="flex-1 py-3 bg-slate-200 text-slate-900 font-semibold rounded-lg hover:bg-slate-300 transition-colors"
              >
                Record Again
              </button>
              <button
                onClick={handleConfirmAndSave}
                className="flex-1 py-3 bg-emerald-500 text-white font-semibold rounded-lg hover:bg-emerald-600 transition-colors"
              >
                Confirm & Save
              </button>
            </div>
          </motion.div>
        )

      default:
        return null
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-slate-600" />
            </button>

            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Record Verse</h2>
              <p className="text-sm text-slate-600 mt-1">
                {phase === 'setup' && 'Prepare for recording'}
                {phase === 'recording' && 'Recite the verse clearly'}
                {phase === 'results' && 'Review your recitation'}
              </p>
            </div>

            <AnimatePresence mode="wait">{renderPhaseContent()}</AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
