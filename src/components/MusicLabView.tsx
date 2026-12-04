import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Music,
  Play,
  Plus,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  MusicComposition,
  MusicTheoryDrill,
  StudentProfile,
} from '../types';
import { StudentAuthForm } from './StudentAuthModal';

interface MusicLabViewProps {
  isAuthenticated: boolean;
  currentUser: StudentProfile;
  registeredStudents: StudentProfile[];
  compositions: MusicComposition[];
  drills: MusicTheoryDrill[];
  onStudentLogin: (payload: {
    fullName: string;
    dateOfBirth: string;
    email: string;
    university: string;
    interest: string;
  }) => Promise<void>;
  onStudentLogout: () => Promise<void>;
  onSaveComposition: (payload: {
    title: string;
    bpm: number;
    waveform: 'sine' | 'triangle' | 'warm-organ';
    grid: boolean[][];
  }) => Promise<void>;
  onDeleteComposition: (id: string) => Promise<void>;
  onSolveDrill: (drillId: string) => Promise<void>;
}

const KEYS: { note: string; freq440: number; isBlack: boolean }[] = [
  { note: 'C4', freq440: 261.63, isBlack: false },
  { note: 'C#4', freq440: 277.18, isBlack: true },
  { note: 'D4', freq440: 293.66, isBlack: false },
  { note: 'D#4', freq440: 311.13, isBlack: true },
  { note: 'E4', freq440: 329.63, isBlack: false },
  { note: 'F4', freq440: 349.23, isBlack: false },
  { note: 'F#4', freq440: 369.99, isBlack: true },
  { note: 'G4', freq440: 392.0, isBlack: false },
  { note: 'G#4', freq440: 415.3, isBlack: true },
  { note: 'A4', freq440: 440.0, isBlack: false },
  { note: 'A#4', freq440: 466.16, isBlack: true },
  { note: 'B4', freq440: 493.88, isBlack: false },
  { note: 'C5', freq440: 523.25, isBlack: false },
];

const CHORD_VOICINGS: {
  label: string;
  ratio: string;
  notes: number[];
}[] = [
  { label: 'Major Triad (I)', ratio: '4 : 5 : 6', notes: [261.63, 329.63, 392.0] },
  { label: 'Minor Seventh', ratio: '10 : 12 : 15 : 18', notes: [261.63, 311.13, 392.0, 466.16] },
  { label: 'Pythagorean Fifth', ratio: '2 : 3', notes: [261.63, 392.0] },
  { label: 'Dominant Seventh', ratio: '4 : 5 : 6 : 7', notes: [261.63, 329.63, 392.0, 466.16] },
];

const TRACKS: { label: string; freq: number }[] = [
  { label: 'C5 Lead', freq: 523.25 },
  { label: 'G4 Fifth', freq: 392.0 },
  { label: 'E4 Third', freq: 329.63 },
  { label: 'C3 Bass', freq: 130.81 },
];

const DEFAULT_GRID: boolean[][] = [
  [true, false, false, false, true, false, false, false],
  [false, false, true, false, false, false, true, false],
  [false, true, false, true, false, true, false, true],
  [true, false, false, false, true, false, false, false],
];

export const MusicLabView: React.FC<MusicLabViewProps> = ({
  isAuthenticated,
  currentUser,
  registeredStudents,
  compositions,
  drills,
  onStudentLogin,
  onStudentLogout,
  onSaveComposition,
  onDeleteComposition,
  onSolveDrill,
}) => {
  const [waveform, setWaveform] = useState<'sine' | 'triangle' | 'warm-organ'>('triangle');
  const [tuningHz, setTuningHz] = useState<440 | 415>(440);
  const [activeNoteLabel, setActiveNoteLabel] = useState<string>('Ready · Click any key or voicing');

  // Sequencer state
  const [bpm, setBpm] = useState<number>(88);
  const [grid, setGrid] = useState<boolean[][]>(DEFAULT_GRID);
  const [isPlayingSeq, setIsPlayingSeq] = useState(false);
  const [currentStep, setCurrentStep] = useState<number>(-1);
  const [compTitle, setCompTitle] = useState('');
  const [savingComp, setSavingComp] = useState(false);
  const [seqError, setSeqError] = useState('');

  // Drill state
  const [selectedChoices, setSelectedChoices] = useState<Record<string, number>>({});
  const [drillFeedback, setDrillFeedback] = useState<Record<string, 'correct' | 'incorrect'>>({});

  // Web Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return { ctx: audioCtxRef.current, analyser: analyserRef.current! };
  }, []);

  const playTone = useCallback(
    (freq440: number, durationSec = 0.55, startOffsetSec = 0, gainPeak = 0.16) => {
      const audio = ensureAudioContext();
      if (!audio) return;
      const { ctx, analyser } = audio;
      const scaledFreq = freq440 * (tuningHz / 440);
      const now = ctx.currentTime + startOffsetSec;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = waveform === 'warm-organ' ? 'sawtooth' : waveform;
      osc.frequency.setValueAtTime(scaledFreq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(waveform === 'warm-organ' ? 1400 : 3200, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(analyser);

      osc.start(now);
      osc.stop(now + durationSec + 0.03);
    },
    [ensureAudioContext, tuningHz, waveform]
  );

  // Oscilloscope animation loop
  useEffect(() => {
    if (!isAuthenticated) return;
    const draw = () => {
      const canvas = canvasRef.current;
      const analyser = analyserRef.current;
      if (canvas && analyser) {
        const ctx2d = canvas.getContext('2d');
        if (ctx2d) {
          const bufferLength = analyser.fftSize;
          const dataArray = new Uint8Array(bufferLength);
          analyser.getByteTimeDomainData(dataArray);

          ctx2d.fillStyle = '#FAF9F6';
          ctx2d.fillRect(0, 0, canvas.width, canvas.height);

          ctx2d.strokeStyle = '#E7E5E4';
          ctx2d.lineWidth = 1;
          ctx2d.beginPath();
          ctx2d.moveTo(0, canvas.height / 2);
          ctx2d.lineTo(canvas.width, canvas.height / 2);
          ctx2d.stroke();

          ctx2d.strokeStyle = '#1B365D';
          ctx2d.lineWidth = 2;
          ctx2d.beginPath();
          const sliceWidth = canvas.width / bufferLength;
          let x = 0;
          for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = (v * canvas.height) / 2;
            if (i === 0) ctx2d.moveTo(x, y);
            else ctx2d.lineTo(x, y);
            x += sliceWidth;
          }
          ctx2d.stroke();
        }
      }
      rafRef.current = window.requestAnimationFrame(draw);
    };
    rafRef.current = window.requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [isAuthenticated]);

  // Step sequencer loop
  useEffect(() => {
    if (!isPlayingSeq || !isAuthenticated) {
      setCurrentStep(-1);
      return;
    }
    const stepMs = (60 / bpm / 2) * 1000; // eighth-note pulse
    let step = 0;
    const tick = () => {
      setCurrentStep(step);
      TRACKS.forEach((track, rowIdx) => {
        if (grid[rowIdx]?.[step]) {
          playTone(track.freq, 0.34, 0, 0.11);
        }
      });
      step = (step + 1) % 8;
    };
    tick();
    const timer = window.setInterval(tick, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlayingSeq, isAuthenticated, bpm, grid, playTone]);

  // Stop sequencer if user signs out
  useEffect(() => {
    if (!isAuthenticated) {
      setIsPlayingSeq(false);
    }
  }, [isAuthenticated]);

  const toggleGridCell = (rowIdx: number, colIdx: number) => {
    setGrid((prev) =>
      prev.map((row, r) =>
        r === rowIdx ? row.map((val, c) => (c === colIdx ? !val : val)) : row
      )
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compTitle.trim()) return;
    setSavingComp(true);
    setSeqError('');
    try {
      await onSaveComposition({
        title: compTitle.trim(),
        bpm,
        waveform,
        grid,
      });
      setCompTitle('');
    } catch (err) {
      setSeqError(err instanceof Error ? err.message : 'Unable to save composition.');
    } finally {
      setSavingComp(false);
    }
  };

  const handleLoadComposition = (comp: MusicComposition) => {
    setBpm(comp.bpm);
    setWaveform(comp.waveform);
    setGrid(comp.grid.map((row) => [...row]));
  };

  const handlePlayDrill = (drill: MusicTheoryDrill) => {
    setActiveNoteLabel(`Auditioning: ${drill.title}`);
    if (drill.playbackMode === 'harmonic') {
      drill.frequencies.forEach((f) => playTone(f, 0.9, 0, 0.11));
    } else {
      drill.frequencies.forEach((f, idx) => playTone(f, 0.55, idx * 0.45, 0.14));
    }
  };

  const handleCheckDrill = async (drill: MusicTheoryDrill) => {
    const picked = selectedChoices[drill.id];
    if (picked === undefined) return;
    if (picked === drill.correctIndex) {
      setDrillFeedback((prev) => ({ ...prev, [drill.id]: 'correct' }));
      if (!drill.solvedByUser) {
        await onSolveDrill(drill.id);
      }
    } else {
      setDrillFeedback((prev) => ({ ...prev, [drill.id]: 'incorrect' }));
    }
  };

  if (!isAuthenticated) {
    return (
      <div
        className="rounded-lg overflow-hidden border border-stone-200 p-6 sm:p-10 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(rgba(24, 24, 27, 0.42), rgba(24, 24, 27, 0.56)), url('/src/assets/images/library_shelves_wallpaper_1796383425947.jpg')`,
        }}
      >
        <div className="bg-[#FAF9F6]/95 backdrop-blur-sm border border-stone-200 rounded-lg p-6 sm:p-8 max-w-2xl mx-auto shadow-lg">
          <div className="flex items-start gap-3.5 pb-5 border-b border-stone-200">
            <div className="w-10 h-10 rounded-md bg-white border border-stone-200 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#1B365D]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-stone-900">
                Student Login Required for Music Lab
              </h2>
              <p className="mt-1 text-sm font-medium text-[#1B365D]">
                To use the music lab, you have to log in as a student.
              </p>
              <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                Sign in with your full name, date of birth, university email, university name, and academic interest to unlock the harmonic synthesizer, counterpoint sequencer, and ear-training drills.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <StudentAuthForm
              registeredStudents={registeredStudents}
              onLogin={onStudentLogin}
              submitLabel="Sign In & Unlock Music Lab"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Authenticated Student Banner */}
      <div className="bg-white border border-stone-200 rounded-lg px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-stone-700">
          <Music className="w-4 h-4 text-[#1B365D] shrink-0" />
          <span>
            Signed in as <strong className="text-stone-900">{currentUser.name}</strong> ·{' '}
            {currentUser.university}
          </span>
        </div>
        <button
          type="button"
          onClick={onStudentLogout}
          className="text-xs font-medium text-stone-600 hover:text-stone-900 self-start sm:self-auto"
        >
          Sign Out & Lock Lab
        </button>
      </div>

      {/* Section 1: Harmonic Synthesizer & Oscilloscope */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-stone-200 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-stone-200">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Acoustic & Harmonic Synthesizer
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Explore harmonic intervals, concert pitch standards, and real-time waveform interference.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-md text-xs">
                {(['sine', 'triangle', 'warm-organ'] as const).map((wf) => (
                  <button
                    key={wf}
                    type="button"
                    onClick={() => setWaveform(wf)}
                    className={`px-2.5 py-1 font-medium rounded-sm capitalize ${
                      waveform === wf ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                    }`}
                  >
                    {wf === 'warm-organ' ? 'Organ' : wf}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-md text-xs font-mono-tabular">
                <button
                  type="button"
                  onClick={() => setTuningHz(440)}
                  className={`px-2.5 py-1 rounded-sm ${
                    tuningHz === 440 ? 'bg-white text-stone-900 shadow-xs font-semibold' : 'text-stone-600'
                  }`}
                >
                  440 Hz
                </button>
                <button
                  type="button"
                  onClick={() => setTuningHz(415)}
                  className={`px-2.5 py-1 rounded-sm ${
                    tuningHz === 415 ? 'bg-white text-stone-900 shadow-xs font-semibold' : 'text-stone-600'
                  }`}
                >
                  415 Hz
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-stone-200 rounded-md p-3">
            <div className="flex items-center justify-between text-xs text-stone-500 mb-2">
              <span>Real-Time Waveform Oscilloscope</span>
              <span className="font-mono-tabular text-stone-800">{activeNoteLabel}</span>
            </div>
            <canvas
              ref={canvasRef}
              width={720}
              height={110}
              className="w-full h-[110px] rounded border border-stone-200 bg-[#FAF9F6]"
            />
          </div>

          {/* Playable Keyboard */}
          <div>
            <div className="text-xs font-semibold text-stone-700 mb-2">
              Chromatic Keyboard (C4 – C5)
            </div>
            <div className="grid grid-cols-7 sm:grid-cols-13 gap-1.5">
              {KEYS.map((k) => {
                const displayHz = (k.freq440 * (tuningHz / 440)).toFixed(1);
                return (
                  <button
                    key={k.note}
                    type="button"
                    onClick={() => {
                      setActiveNoteLabel(`${k.note} · ${displayHz} Hz (${waveform})`);
                      playTone(k.freq440, 0.65, 0, 0.16);
                    }}
                    className={`py-4 px-1 rounded-md border text-center transition-colors active:scale-[0.98] ${
                      k.isBlack
                        ? 'bg-stone-900 border-stone-800 text-stone-100 hover:bg-[#1B365D]'
                        : 'bg-[#FAF9F6] border-stone-300 text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="text-xs font-bold">{k.note}</div>
                    <div className="mt-1 font-mono-tabular text-[10px] opacity-75">
                      {displayHz}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chord & Ratio Voicings */}
          <div className="pt-3 border-t border-stone-100">
            <div className="text-xs font-semibold text-stone-700 mb-2">
              Audition Harmonic Voicings
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
              {CHORD_VOICINGS.map((v) => (
                <button
                  key={v.label}
                  type="button"
                  onClick={() => {
                    setActiveNoteLabel(`${v.label} · Ratio ${v.ratio}`);
                    v.notes.forEach((f) => playTone(f, 0.9, 0, 0.09));
                  }}
                  className="p-3 text-left bg-[#FAF9F6] hover:bg-stone-100 border border-stone-200 rounded-md transition-colors"
                >
                  <div className="text-xs font-semibold text-stone-900">{v.label}</div>
                  <div className="mt-0.5 font-mono-tabular text-[11px] text-[#1B365D]">
                    {v.ratio}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Saved Student Etudes */}
        <aside className="lg:col-span-4 bg-white border border-stone-200 rounded-lg p-5 space-y-4">
          <div className="pb-3 border-b border-stone-200">
            <h3 className="text-base font-bold text-stone-900">Saved Study Etudes</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Load peer focus loops or save your own counterpoint pattern.
            </p>
          </div>

          <div className="space-y-2.5">
            {compositions.map((comp) => (
              <div
                key={comp.id}
                className="p-3.5 bg-[#FAF9F6] border border-stone-200 rounded-md space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-stone-900">{comp.title}</div>
                    <div className="text-[11px] text-stone-500 font-mono-tabular mt-0.5">
                      {comp.authorName} · {comp.bpm} BPM · {comp.waveform}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteComposition(comp.id)}
                    aria-label={`Delete ${comp.title}`}
                    className="p-1 text-stone-400 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleLoadComposition(comp)}
                  className="w-full py-1.5 text-xs font-semibold text-[#1B365D] bg-white border border-stone-200 hover:border-[#1B365D] rounded-md transition-colors"
                >
                  Load into Sequencer
                </button>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Section 2: 8-Step Counterpoint Sequencer */}
      <section className="bg-white border border-stone-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-200">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              Polyphonic Focus & Counterpoint Sequencer
            </h2>
            <p className="text-xs text-stone-500">
              Program an 8-beat harmonic study loop and save it to your student workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-stone-700 font-mono-tabular">
              <span>{bpm} BPM</span>
              <input
                type="range"
                min={55}
                max={140}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-24 accent-[#1B365D]"
              />
            </label>

            <button
              type="button"
              onClick={() => setIsPlayingSeq((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                isPlayingSeq
                  ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                  : 'bg-[#1B365D] text-white hover:bg-[#132744]'
              }`}
            >
              {isPlayingSeq ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  Stop Loop
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Play Loop
                </>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-2 overflow-x-auto">
          {TRACKS.map((track, rowIdx) => (
            <div key={track.label} className="flex items-center gap-2 min-w-[460px]">
              <div className="w-24 shrink-0 text-xs font-mono-tabular font-semibold text-stone-700">
                {track.label}
              </div>
              <div className="flex-1 grid grid-cols-8 gap-1.5">
                {Array.from({ length: 8 }, (_, colIdx) => {
                  const active = Boolean(grid[rowIdx]?.[colIdx]);
                  const isPlayhead = currentStep === colIdx;
                  return (
                    <button
                      key={colIdx}
                      type="button"
                      onClick={() => toggleGridCell(rowIdx, colIdx)}
                      aria-label={`${track.label} step ${colIdx + 1}`}
                      className={`h-9 rounded-md border transition-colors ${
                        active
                          ? 'bg-[#1B365D] border-[#1B365D]'
                          : 'bg-[#FAF9F6] border-stone-200 hover:border-stone-400'
                      } ${isPlayhead ? 'ring-2 ring-amber-500 ring-offset-1' : ''}`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {seqError && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
            {seqError}
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={compTitle}
            onChange={(e) => setCompTitle(e.target.value)}
            placeholder="Name your study composition (e.g., Late-Night Dorian Pulse)..."
            className="flex-1 px-3.5 py-2 text-xs bg-[#FAF9F6] border border-stone-200 rounded-md focus:outline-none focus:border-[#1B365D] focus:bg-white"
          />
          <button
            type="submit"
            disabled={savingComp || !compTitle.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-50 rounded-md whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {savingComp ? 'Saving...' : 'Save Composition'}
          </button>
        </form>
      </section>

      {/* Section 3: Ear-Training & Acoustic Theory Drills */}
      <section className="bg-white border border-stone-200 rounded-lg p-6 space-y-4">
        <div className="pb-4 border-b border-stone-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              Acoustic Theory & Ear-Training Drills
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Audition intervals and harmonic voicings synthesized live to verify your musical acoustics mastery.
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-stone-800">
            {drills.filter((d) => d.solvedByUser).length} / {drills.length} Solved
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {drills.map((drill) => {
            const feedback = drillFeedback[drill.id];
            const solved = drill.solvedByUser || feedback === 'correct';
            return (
              <div
                key={drill.id}
                className="p-4 bg-[#FAF9F6] border border-stone-200 rounded-md flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                    <span className="text-stone-500">{drill.topic}</span>
                    {solved && (
                      <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Solved
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-stone-900">{drill.title}</h3>
                  <p className="text-xs text-stone-600 leading-relaxed">{drill.prompt}</p>

                  <button
                    type="button"
                    onClick={() => handlePlayDrill(drill)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B365D] bg-white border border-stone-200 hover:border-[#1B365D] rounded-md transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Play Audio Prompt
                  </button>

                  <div className="space-y-1.5 pt-1">
                    {drill.options.map((opt, idx) => (
                      <label
                        key={opt}
                        className="flex items-start gap-2 text-xs text-stone-800 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={`drill-${drill.id}`}
                          checked={selectedChoices[drill.id] === idx}
                          onChange={() =>
                            setSelectedChoices((prev) => ({ ...prev, [drill.id]: idx }))
                          }
                          className="mt-0.5 accent-[#1B365D]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-stone-200">
                  <button
                    type="button"
                    onClick={() => handleCheckDrill(drill)}
                    disabled={selectedChoices[drill.id] === undefined}
                    className="w-full py-1.5 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-45 rounded-md transition-colors"
                  >
                    Verify Answer
                  </button>

                  {feedback === 'incorrect' && (
                    <div className="text-xs text-red-700">
                      Not quite—listen to the harmonic spacing again and retry.
                    </div>
                  )}

                  {solved && (
                    <div className="text-xs text-emerald-800 leading-relaxed">
                      {drill.explanation}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
