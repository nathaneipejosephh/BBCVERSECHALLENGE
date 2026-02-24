'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { MicIcon, StopIcon, RefreshIcon, CheckCircleIcon, XCircleIcon, XIcon, AlertIcon, CheckIcon } from './Icons';
import { segmentAndVerify, type VerseSegmentResult } from '@/lib/multiVerseSegmentation';

interface VerseEntry {
  verse: number;
  text: string;
  done: boolean;
}

interface MultiVerseRecorderProps {
  chapter: number;
  chapterLabel: string; // e.g. "John 1" or "Psalm 23"
  allVerses: VerseEntry[];
  participantName: string;
  participantId: number;
  challengeId?: number;
  onClose: () => void;
  onSaved: (passedVerses: number[]) => void;
}

type Phase = 'select' | 'ready' | 'listening' | 'processing' | 'results';

const PASS_THRESHOLD = 80;

/* ── Shared styles ────────────────────────────────────────────────────────── */
const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '24px', zIndex: 500, animation: 'fadeIn .15s ease both',
};
const modalBox: React.CSSProperties = {
  background: 'var(--bg-card)', border: '1px solid var(--border-hi)',
  borderRadius: '14px', width: '100%', maxWidth: '560px',
  maxHeight: '90vh', overflow: 'auto',
  animation: 'scaleIn .15s ease both',
  boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
};
const divider: React.CSSProperties = { height: '1px', background: 'var(--border)' };

function btnStyle(variant: 'primary' | 'secondary' | 'ghost' | 'success' | 'danger'): React.CSSProperties {
  const base: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '9px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '500',
    cursor: 'pointer', border: '1px solid transparent',
  };
  if (variant === 'primary')   return { ...base, background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' };
  if (variant === 'secondary') return { ...base, background: 'var(--bg-hover)', color: 'var(--txt)', borderColor: 'var(--border-hi)' };
  if (variant === 'ghost')     return { ...base, background: 'transparent', color: 'var(--txt-2)', borderColor: 'transparent' };
  if (variant === 'success')   return { ...base, background: 'var(--green-bg)', color: 'var(--green)', borderColor: 'var(--green-bd)' };
  if (variant === 'danger')    return { ...base, background: 'var(--red-bg)', color: 'var(--red)', borderColor: 'var(--red-bd)' };
  return base;
}

function scoreColor(score: number): string {
  if (score >= PASS_THRESHOLD) return 'var(--green)';
  if (score >= 60) return 'var(--amber)';
  return 'var(--red)';
}

export default function MultiVerseRecorder({
  chapter, chapterLabel, allVerses, participantName, participantId,
  challengeId = 1, onClose, onSaved,
}: MultiVerseRecorderProps) {

  // Selection state — default: all incomplete verses pre-checked
  const [selected, setSelected] = useState<Set<number>>(
    () => new Set(allVerses.filter(v => !v.done).map(v => v.verse))
  );

  const [phase, setPhase] = useState<Phase>('select');
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [isSupported, setIsSupported] = useState(true);
  const [micError, setMicError] = useState('');
  const [results, setResults] = useState<VerseSegmentResult[]>([]);
  const [saving, setSaving] = useState(false);

  // The actual verse sequence passed to the segmenter (resolved at confirm time)
  const [verseSequence, setVerseSequence] = useState<Array<{ verse: number; text: string }>>([]);

  const recRef = useRef<any>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finalTranscriptRef = useRef('');

  const incompleteCount = allVerses.filter(v => !v.done).length;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const API = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setIsSupported(!!API);
    }
    return () => {
      stopTimer();
      if (recRef.current) { try { recRef.current.abort(); } catch {} }
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape' && phase !== 'listening') onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, phase]);

  function toggleVerse(v: number) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(v)) next.delete(v); else next.add(v);
      return next;
    });
  }

  function selectIncomplete() { setSelected(new Set(allVerses.filter(v => !v.done).map(v => v.verse))); }
  function selectAll()        { setSelected(new Set(allVerses.map(v => v.verse))); }
  function clearAll()         { setSelected(new Set()); }

  function handleConfirmSelection() {
    const seq = allVerses
      .filter(v => selected.has(v.verse))
      .sort((a, b) => a.verse - b.verse)
      .map(v => ({ verse: v.verse, text: v.text }));
    setVerseSequence(seq);
    setPhase('ready');
  }

  function startTimer() {
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed(s => s + 1), 1000);
  }
  function stopTimer() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }
  function formatTime(s: number) {
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  const startListening = useCallback(() => {
    setMicError('');
    const API = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!API) return;

    const rec = new API();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    finalTranscriptRef.current = '';
    setTranscript('');
    setInterimText('');

    rec.onstart = () => { setPhase('listening'); startTimer(); };

    rec.onresult = (e: any) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const seg = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalTranscriptRef.current += (finalTranscriptRef.current ? ' ' : '') + seg.trim();
          setTranscript(finalTranscriptRef.current);
        } else {
          interim += seg;
        }
      }
      setInterimText(interim);
    };

    rec.onerror = (e: any) => {
      stopTimer();
      if (e.error === 'not-allowed') {
        setMicError('Microphone access denied. Please allow microphone access and try again.');
      } else if (e.error !== 'no-speech') {
        setMicError(`Microphone error: ${e.error}`);
      }
      setPhase('ready');
    };

    rec.onend = () => {
      stopTimer();
      setInterimText('');
      const full = finalTranscriptRef.current.trim();
      if (full) {
        setPhase('processing');
        setTimeout(() => {
          const segs = segmentAndVerify(full, verseSequence, PASS_THRESHOLD);
          setResults(segs);
          setPhase('results');
        }, 400);
      } else {
        setPhase('ready');
      }
    };

    recRef.current = rec;
    try { rec.start(); } catch { setMicError('Could not start microphone.'); }
  }, [verseSequence]);

  function stopListening() {
    if (recRef.current) { try { recRef.current.stop(); } catch {} }
  }

  async function handleSave() {
    setSaving(true);
    const res = await fetch('/api/progress/multi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        participantId,
        chapter,
        challengeId,
        results: results.map(r => ({
          verse: r.verse,
          score: r.score,
          passed: r.passed,
          segment: r.segment,
        })),
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (data.success) {
      onSaved(data.passed);
      onClose();
    }
  }

  function handleRetry() {
    setResults([]);
    setTranscript('');
    setInterimText('');
    setElapsed(0);
    finalTranscriptRef.current = '';
    setPhase('select');
  }

  const passCount = results.filter(r => r.passed).length;

  return (
    <div style={overlay} onClick={e => { if (e.target === e.currentTarget && phase !== 'listening') onClose(); }}>
      <div style={modalBox}>

        {/* Header */}
        <div style={{ padding: '20px 24px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '10px', fontWeight: '700', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
              Multi-verse &middot; {chapterLabel} &middot; {participantName}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--txt-2)' }}>
              {phase === 'select'
                ? `${incompleteCount} incomplete verse${incompleteCount !== 1 ? 's' : ''}`
                : phase === 'results'
                ? `${passCount} of ${results.length} verse${results.length !== 1 ? 's' : ''} passed`
                : `Recording ${verseSequence.length} verse${verseSequence.length !== 1 ? 's' : ''}`}
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={phase === 'listening'}
            style={{ ...btnStyle('ghost'), padding: '6px', flexShrink: 0, opacity: phase === 'listening' ? 0.3 : 1 }}
          >
            <XIcon size={14} />
          </button>
        </div>

        <div style={divider} />

        <div style={{ padding: '20px 24px 24px' }}>

          {/* Browser unsupported warning */}
          {!isSupported && phase !== 'select' && (
            <div style={{ padding: '14px', background: 'var(--amber-bg)', border: '1px solid var(--amber-bd)', borderRadius: '8px', color: 'var(--amber)', fontSize: '13px', display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <AlertIcon size={14} style={{ flexShrink: 0, marginTop: '1px' }} />
              Speech recognition is not supported in this browser. Use Chrome or Edge.
            </div>
          )}

          {micError && (
            <div style={{ padding: '12px 14px', background: 'var(--red-bg)', border: '1px solid var(--red-bd)', borderRadius: '8px', color: 'var(--red)', fontSize: '13px', marginBottom: '16px', display: 'flex', gap: '8px' }}>
              <AlertIcon size={14} style={{ flexShrink: 0, marginTop: '1px' }} />
              {micError}
            </div>
          )}

          {/* ── SELECT PHASE ─────────────────────────────────────────── */}
          {phase === 'select' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

              {/* Quick-select toolbar */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button onClick={selectIncomplete} style={{ ...btnStyle('secondary'), fontSize: '12px', padding: '6px 12px' }}>
                  Select incomplete
                </button>
                <button onClick={selectAll} style={{ ...btnStyle('secondary'), fontSize: '12px', padding: '6px 12px' }}>
                  Select all
                </button>
                <button onClick={clearAll} style={{ ...btnStyle('ghost'), fontSize: '12px', padding: '6px 12px' }}>
                  Clear
                </button>
              </div>

              {/* Verse checklist */}
              <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', maxHeight: '340px', overflowY: 'auto' }}>
                {allVerses.length === 0 && (
                  <div style={{ padding: '16px', fontSize: '13px', color: 'var(--txt-3)', textAlign: 'center' }}>
                    No verses found for this challenge.
                  </div>
                )}
                {allVerses.map((v, i) => (
                  <label
                    key={v.verse}
                    style={{
                      display: 'flex', gap: '12px', padding: '10px 14px',
                      borderBottom: i < allVerses.length - 1 ? '1px solid var(--border)' : 'none',
                      alignItems: 'flex-start', cursor: 'pointer',
                      background: selected.has(v.verse) ? 'var(--bg-hover)' : 'transparent',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(v.verse)}
                      onChange={() => toggleVerse(v.verse)}
                      style={{ marginTop: '2px', flexShrink: 0, accentColor: 'var(--accent)', width: '14px', height: '14px' }}
                    />
                    <span className="font-mono" style={{ fontSize: '10px', fontWeight: '700', color: 'var(--accent)', flexShrink: 0, paddingTop: '2px', width: '44px' }}>
                      {chapter}:{v.verse}
                    </span>
                    <span className="font-verse" style={{ fontSize: '12px', color: 'var(--txt-2)', lineHeight: 1.55, flex: 1 }}>
                      {v.text.slice(0, 60)}{v.text.length > 60 ? '…' : ''}
                    </span>
                    {v.done && (
                      <span style={{
                        fontSize: '10px', fontWeight: '600', color: 'var(--green)',
                        background: 'var(--green-bg)', border: '1px solid var(--green-bd)',
                        borderRadius: '4px', padding: '1px 6px', flexShrink: 0,
                      }}>
                        done
                      </span>
                    )}
                  </label>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--txt-3)' }}>
                  {selected.size} verse{selected.size !== 1 ? 's' : ''} selected
                </span>
                <button
                  onClick={handleConfirmSelection}
                  disabled={selected.size === 0}
                  style={{ ...btnStyle('primary'), opacity: selected.size === 0 ? 0.4 : 1 }}
                >
                  <MicIcon size={14} />
                  Start recording {selected.size > 0 ? `${selected.size} verse${selected.size !== 1 ? 's' : ''}` : ''}
                </button>
              </div>
            </div>
          )}

          {/* ── READY PHASE ──────────────────────────────────────────── */}
          {phase === 'ready' && isSupported && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ fontSize: '13px', color: 'var(--txt-2)', lineHeight: 1.6 }}>
                Recite the following verses in order. The system will automatically match each verse.
              </div>

              {/* Verse preview list */}
              <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
                {verseSequence.map((v, i) => (
                  <div key={v.verse} style={{
                    display: 'flex', gap: '12px', padding: '10px 14px',
                    borderBottom: i < verseSequence.length - 1 ? '1px solid var(--border)' : 'none',
                    alignItems: 'flex-start',
                  }}>
                    <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0, paddingTop: '2px', width: '44px' }}>
                      {chapter}:{v.verse}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--txt-2)', lineHeight: 1.5 }}>
                      {v.text.slice(0, 70)}{v.text.length > 70 ? '…' : ''}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: '11px', color: 'var(--txt-3)', textAlign: 'center' }}>
                Grace threshold: {PASS_THRESHOLD}% per verse
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setPhase('select')} style={{ ...btnStyle('ghost') }}>
                  ← Back
                </button>
                <button onClick={startListening} style={{ ...btnStyle('primary'), flex: 1, justifyContent: 'center' }}>
                  <MicIcon size={15} />
                  Start recording
                </button>
              </div>
            </div>
          )}

          {/* ── LISTENING PHASE ──────────────────────────────────────── */}
          {phase === 'listening' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className="rec-dot" />
                  <span style={{ fontSize: '11px', color: 'var(--red)', fontWeight: '700', letterSpacing: '0.08em' }}>
                    RECORDING {verseSequence.length} VERSES
                  </span>
                </div>
                <span style={{ fontSize: '12px', fontFamily: 'monospace', color: 'var(--txt-2)' }}>
                  {formatTime(elapsed)}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div className="wave">
                  {Array.from({ length: 7 }).map((_, i) => <span key={i} />)}
                </div>
              </div>

              <div style={{
                minHeight: '90px', background: 'var(--bg-input)', border: '1px solid var(--border)',
                borderRadius: '8px', padding: '12px 14px', fontSize: '13px', lineHeight: '1.6',
              }}>
                {transcript && <span style={{ color: 'var(--txt)' }}>{transcript} </span>}
                {interimText && <span style={{ color: 'var(--txt-2)', fontStyle: 'italic' }}>{interimText}</span>}
                {!transcript && !interimText && <span style={{ color: 'var(--txt-3)' }}>Listening…</span>}
              </div>

              <button onClick={stopListening} style={{ ...btnStyle('danger'), justifyContent: 'center' }}>
                <StopIcon size={14} />
                Stop recording
              </button>
            </div>
          )}

          {/* ── PROCESSING PHASE ─────────────────────────────────────── */}
          {phase === 'processing' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '32px 0' }}>
              <div style={{ color: 'var(--txt-2)', fontSize: '13px' }}>
                Analyzing {verseSequence.length} verses…
              </div>
            </div>
          )}

          {/* ── RESULTS PHASE ────────────────────────────────────────── */}
          {phase === 'results' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

              {/* Summary banner */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: '14px',
                padding: '14px 16px',
                background: passCount === results.length ? 'var(--green-bg)' : passCount > 0 ? 'var(--accent-bg)' : 'var(--red-bg)',
                border: `1px solid ${passCount === results.length ? 'var(--green-bd)' : passCount > 0 ? 'var(--accent-bd)' : 'var(--red-bd)'}`,
                borderRadius: '10px',
              }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: '700', color: passCount === results.length ? 'var(--green)' : passCount > 0 ? 'var(--accent)' : 'var(--red)' }}>
                    {passCount} of {results.length} verse{results.length !== 1 ? 's' : ''} passed
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--txt-2)', marginTop: '2px' }}>
                    {passCount === 0
                      ? 'No verses passed. Try again.'
                      : passCount === results.length
                      ? 'All verses passed!'
                      : `${results.length - passCount} verse${results.length - passCount !== 1 ? 's' : ''} need more practice.`}
                  </div>
                </div>
              </div>

              {/* Per-verse results */}
              <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
                {results.map((r, i) => (
                  <div key={r.verse} style={{
                    display: 'flex', gap: '12px', padding: '12px 14px',
                    borderBottom: i < results.length - 1 ? '1px solid var(--border)' : 'none',
                    alignItems: 'center',
                  }}>
                    <div style={{ flexShrink: 0, color: r.passed ? 'var(--green)' : 'var(--red)' }}>
                      {r.passed ? <CheckCircleIcon size={16} /> : <XCircleIcon size={16} />}
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--txt-2)', flexShrink: 0, width: '44px', fontFamily: 'monospace' }}>
                      {chapter}:{r.verse}
                    </span>
                    <div style={{ flex: 1, background: 'var(--bg-hover)', borderRadius: '99px', height: '5px', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', width: `${r.score}%`, borderRadius: '99px',
                        background: scoreColor(r.score), transition: 'width .4s ease',
                      }} />
                    </div>
                    <span style={{ fontSize: '12px', fontFamily: 'monospace', color: scoreColor(r.score), flexShrink: 0, width: '36px', textAlign: 'right' }}>
                      {Math.round(r.score)}%
                    </span>
                  </div>
                ))}
              </div>

              {/* What was heard */}
              {transcript && (
                <details style={{ fontSize: '12px', color: 'var(--txt-2)' }}>
                  <summary style={{ cursor: 'pointer', userSelect: 'none', marginBottom: '6px' }}>
                    What was heard
                  </summary>
                  <div style={{ padding: '10px 12px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '7px', lineHeight: 1.6 }}>
                    {transcript}
                  </div>
                </details>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={handleRetry} style={{ ...btnStyle('secondary'), flex: 1, justifyContent: 'center' }}>
                  <RefreshIcon size={13} /> Try again
                </button>
                {passCount > 0 && (
                  <button onClick={handleSave} disabled={saving} style={{ ...btnStyle('success'), flex: 1, justifyContent: 'center', opacity: saving ? 0.6 : 1 }}>
                    <CheckIcon size={13} />
                    {saving ? 'Saving…' : `Save ${passCount} verse${passCount !== 1 ? 's' : ''}`}
                  </button>
                )}
                {passCount === 0 && (
                  <button onClick={onClose} style={{ ...btnStyle('ghost'), flex: 1, justifyContent: 'center' }}>
                    Close
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
