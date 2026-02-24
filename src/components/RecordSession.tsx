'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Check } from 'lucide-react'
import { useApp } from '@/lib/store'
import { VersionPicker } from './VersionPicker'
import { RecordingModal } from './RecordingModal'
import type { Member, VerseReference, BibleVersion } from '@/types'

type Step = 1 | 2 | 3 | 4

export function RecordSession() {
  const { members, verses } = useApp()
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [selectedVerse, setSelectedVerse] = useState<VerseReference | null>(null)
  const [selectedVersion, setSelectedVersion] = useState<BibleVersion>('KJV')
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false)

  const handleMemberSelect = (member: Member) => {
    setSelectedMember(member)
    setCurrentStep(2)
  }

  const handleVerseSelect = (verse: VerseReference) => {
    setSelectedVerse(verse)
    setCurrentStep(3)
  }

  const handleVersionChange = (versionId: string) => {
    setSelectedVersion(versionId.toUpperCase() as BibleVersion)
  }

  const handleProceedToConfirm = () => {
    setCurrentStep(4)
  }

  const handleStartRecording = () => {
    setIsRecordingModalOpen(true)
  }

  const handleCloseRecordingModal = () => {
    setIsRecordingModalOpen(false)
  }

  const handleReset = () => {
    setCurrentStep(1)
    setSelectedMember(null)
    setSelectedVerse(null)
    setSelectedVersion('KJV')
  }

  const isStepCompleted = (step: Step): boolean => step < currentStep
  const isStepActive = (step: Step): boolean => step === currentStep

  const getStepColor = (step: Step): string => {
    if (isStepCompleted(step) || isStepActive(step)) {
      return 'bg-emerald-500 text-white'
    }
    return 'bg-slate-200 text-slate-600'
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Select Member</h3>
            <div className="grid gap-3 max-h-96 overflow-y-auto">
              {members.map((member) => (
                <motion.button
                  key={member.id}
                  onClick={() => handleMemberSelect(member)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="p-4 bg-white border border-slate-200 rounded-lg hover:border-emerald-300 hover:bg-emerald-50 transition-all text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{member.name}</p>
                      <p className="text-xs text-slate-600 mt-1">
                        {member.passedVerses.length} verses passed • {member.totalPoints} points
                      </p>
                    </div>
                    {member.avatarUrl && (
                      <img
                        src={member.avatarUrl}
                        alt={member.name}
                        className="w-10 h-10 rounded-full ml-3"
                      />
                    )}
                  </div>
                </motion.button>
              ))}
            </div>
            {members.length === 0 && (
              <p className="text-center text-slate-500 py-8">No members available</p>
            )}
          </motion.div>
        )

      case 2:
        return (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Select Verse</h3>
            <div className="grid gap-3 max-h-96 overflow-y-auto">
              {verses.map((verse) => (
                <motion.button
                  key={verse.id}
                  onClick={() => handleVerseSelect(verse)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="p-4 bg-white border border-slate-200 rounded-lg hover:border-emerald-300 hover:bg-emerald-50 transition-all text-left"
                >
                  <p className="font-semibold text-slate-900">{verse.reference}</p>
                  <p className="text-xs text-slate-600 mt-1">
                    {verse.book} {verse.chapter}:{verse.verse}
                  </p>
                </motion.button>
              ))}
            </div>
            {verses.length === 0 && (
              <p className="text-center text-slate-500 py-8">No verses available</p>
            )}
            <button
              onClick={() => setCurrentStep(1)}
              className="mt-4 text-sm text-slate-600 hover:text-slate-900 font-medium"
            >
              Back to Member Selection
            </button>
          </motion.div>
        )

      case 3:
        return (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <h3 className="text-lg font-semibold text-slate-900">Select Version</h3>

            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-xs text-slate-600 font-medium mb-1">Member</p>
              <p className="text-sm font-semibold text-slate-900">{selectedMember?.name}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-xs text-slate-600 font-medium mb-1">Verse</p>
              <p className="text-sm font-semibold text-slate-900">{selectedVerse?.reference}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2">
                Bible Version
              </label>
              <VersionPicker value={selectedVersion.toLowerCase()} onChange={handleVersionChange} />
            </div>

            {selectedVerse && selectedVersion in selectedVerse.versions && (
              <div className="p-4 bg-slate-50 rounded-lg max-h-48 overflow-y-auto">
                <p className="text-xs text-slate-600 font-medium mb-2">Text Preview</p>
                <p className="text-sm leading-relaxed text-slate-700">
                  {selectedVerse.versions[selectedVersion]}
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setCurrentStep(2)}
                className="flex-1 py-3 bg-slate-200 text-slate-900 font-semibold rounded-lg hover:bg-slate-300 transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleProceedToConfirm}
                className="flex-1 py-3 bg-emerald-500 text-white font-semibold rounded-lg hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )

      case 4:
        return (
          <motion.div
            key="step4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <h3 className="text-lg font-semibold text-slate-900">Confirm & Record</h3>

            <div className="space-y-3">
              <div className="p-4 bg-slate-50 rounded-lg flex justify-between items-center">
                <div>
                  <p className="text-xs text-slate-600 font-medium">Member</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">
                    {selectedMember?.name}
                  </p>
                </div>
                {isStepCompleted(2) && <Check className="w-5 h-5 text-emerald-500" />}
              </div>

              <div className="p-4 bg-slate-50 rounded-lg flex justify-between items-center">
                <div>
                  <p className="text-xs text-slate-600 font-medium">Verse</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">
                    {selectedVerse?.reference}
                  </p>
                </div>
                {isStepCompleted(3) && <Check className="w-5 h-5 text-emerald-500" />}
              </div>

              <div className="p-4 bg-slate-50 rounded-lg flex justify-between items-center">
                <div>
                  <p className="text-xs text-slate-600 font-medium">Version</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{selectedVersion}</p>
                </div>
                <Check className="w-5 h-5 text-emerald-500" />
              </div>
            </div>

            {selectedVerse && selectedVersion in selectedVerse.versions && (
              <div className="p-4 bg-slate-50 rounded-lg max-h-48 overflow-y-auto">
                <p className="text-xs text-slate-600 font-medium mb-2">Verse Text</p>
                <p className="text-sm leading-relaxed text-slate-700">
                  {selectedVerse.versions[selectedVersion]}
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setCurrentStep(3)}
                className="flex-1 py-3 bg-slate-200 text-slate-900 font-semibold rounded-lg hover:bg-slate-300 transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleStartRecording}
                className="flex-1 py-3 bg-emerald-500 text-white font-semibold rounded-lg hover:bg-emerald-600 transition-colors"
              >
                Start Recording
              </button>
            </div>
          </motion.div>
        )

      default:
        return null
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          {([1, 2, 3, 4] as const).map((step) => (
            <div key={step} className="flex items-center flex-1">
              <motion.div
                whileHover={{ scale: 1.1 }}
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${getStepColor(step)}`}
              >
                {isStepCompleted(step) ? <Check className="w-5 h-5" /> : step}
              </motion.div>
              {step < 4 && (
                <div
                  className={`flex-1 h-1 mx-2 rounded transition-all ${
                    isStepCompleted((step + 1) as Step) ? 'bg-emerald-500' : 'bg-slate-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between text-xs font-medium text-slate-600">
          <span>Member</span>
          <span>Verse</span>
          <span>Version</span>
          <span>Record</span>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 p-8 shadow-sm">
        <AnimatePresence mode="wait">{renderStep()}</AnimatePresence>
      </div>

      <RecordingModal
        isOpen={isRecordingModalOpen}
        onClose={handleCloseRecordingModal}
        member={selectedMember}
        verse={selectedVerse}
      />
    </div>
  )
}
