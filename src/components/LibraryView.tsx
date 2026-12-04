import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Headphones,
  Loader2,
  Lock,
  Music,
  Pause,
  Play,
  Search,
  Square,
  Upload,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import type {
  MusicComposition,
  MusicTheoryDrill,
  PdfMaterial,
  RigorousSeminar,
  StudentProfile,
  VideoChapter,
  VideoLecture,
} from '../types';
import { RigorousSeminarsSection } from './RigorousSeminarsSection';
import { MusicLabView } from './MusicLabView';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface LibraryViewProps {
  isAuthenticated: boolean;
  currentUser: StudentProfile;
  registeredStudents: StudentProfile[];
  pdfs: PdfMaterial[];
  videos: VideoLecture[];
  seminars: RigorousSeminar[];
  musicCompositions: MusicComposition[];
  musicDrills: MusicTheoryDrill[];
  initialMode?: 'seminars' | 'pdf' | 'video' | 'music';
  initialPdfId?: string | null;
  initialPdfPage?: number | null;
  onUploadPdfMaterial: (payload: {
    title: string;
    course: string;
    subject: string;
    pagesCount: number;
    sections: { page: number; heading: string; content: string }[];
  }) => Promise<PdfMaterial>;
  onTrackPdfProgress: (pdfId: string, page: number) => Promise<void>;
  onTogglePdfComplete: (id: string) => Promise<void>;
  onToggleVideoComplete: (id: string) => Promise<void>;
  onToggleSeminarMastered: (id: string) => Promise<void>;
  onMarkSeminarProblemSolved: (seminarId: string, problemId: string) => Promise<void>;
  onAudioConverted: () => void;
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

type VoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

function formatSec(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = Math.floor(totalSec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  isAuthenticated,
  currentUser,
  registeredStudents,
  pdfs,
  videos,
  seminars,
  musicCompositions,
  musicDrills,
  initialMode = 'seminars',
  initialPdfId,
  initialPdfPage,
  onUploadPdfMaterial,
  onTrackPdfProgress,
  onTogglePdfComplete,
  onToggleVideoComplete,
  onToggleSeminarMastered,
  onMarkSeminarProblemSolved,
  onAudioConverted,
  onStudentLogin,
  onStudentLogout,
  onSaveComposition,
  onDeleteComposition,
  onSolveDrill,
}) => {
  const [mode, setMode] = useState<'seminars' | 'pdf' | 'video' | 'music'>(
    initialPdfId ? 'pdf' : initialMode
  );
  const [selectedPdfId, setSelectedPdfId] = useState<string>(initialPdfId || pdfs[0]?.id || '');
  const [selectedVideoId, setSelectedVideoId] = useState<string>(videos[0]?.id || '');
  const [customAudioText, setCustomAudioText] = useState<{ title: string; text: string } | null>(null);

  // PDF Canvas & Page State
  const initialSelectedPdf = pdfs.find((p) => p.id === (initialPdfId || pdfs[0]?.id)) || pdfs[0];
  const [currentPage, setCurrentPage] = useState(
    initialPdfPage || initialSelectedPdf?.lastReadPage || 1
  );
  const lastTrackedRef = useRef<string>('');
  const [totalPages, setTotalPages] = useState(1);
  const [pdfViewMode, setPdfViewMode] = useState<'canvas' | 'text'>('canvas');
  const [uploadedPdfBytesMap, setUploadedPdfBytesMap] = useState<Record<string, Uint8Array>>({});
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfRenderError, setPdfRenderError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  // PDF-to-Audio State (Studio Gemini TTS + Instant Browser Speech)
  const [audioScope, setAudioScope] = useState<'page' | 'full'>('page');
  const [narrationMode, setNarrationMode] = useState<'verbatim' | 'lecture-summary'>('verbatim');
  const [voiceName, setVoiceName] = useState<VoiceName>('Kore');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [convertingAudio, setConvertingAudio] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);
  const [generatedScript, setGeneratedScript] = useState<string>('');
  const studioAudioRef = useRef<HTMLAudioElement | null>(null);

  // Instant Browser Speech Synthesis State
  const [speechPlaying, setSpeechPlaying] = useState(false);
  const [speechPaused, setSpeechPaused] = useState(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(-1);
  const speechAbortRef = useRef(false);

  // Video Lecture Player State
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoTimeSec, setVideoTimeSec] = useState(0);
  const [videoSpeed, setVideoSpeed] = useState(1);
  const [localVideos, setLocalVideos] = useState<Record<string, string>>({});
  const localVideoInputRef = useRef<HTMLInputElement | null>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);

  // In-PDF Explanatory Video Search & Direct Inline Player State
  const [pdfVideoQuery, setPdfVideoQuery] = useState('');
  const [pdfVideoResults, setPdfVideoResults] = useState<
    { video: VideoLecture; matchedChapter: VideoChapter; score: number }[]
  >([]);
  const [searchingPdfVideos, setSearchingPdfVideos] = useState(false);
  const [inlineVideoId, setInlineVideoId] = useState<string | null>(null);
  const [inlineVideoTimeSec, setInlineVideoTimeSec] = useState(0);
  const [inlineVideoPlaying, setInlineVideoPlaying] = useState(false);
  const [inlineVideoSpeed, setInlineVideoSpeed] = useState(1);

  const activePdf = pdfs.find((p) => p.id === selectedPdfId) || pdfs[0];
  const activeVideo = videos.find((v) => v.id === selectedVideoId) || videos[0];
  const inlineVideo = videos.find((v) => v.id === inlineVideoId) || null;

  const pdfsRef = useRef(pdfs);
  pdfsRef.current = pdfs;

  useEffect(() => {
    if (initialPdfId) {
      setMode('pdf');
      setSelectedPdfId(initialPdfId);
      const target = pdfsRef.current.find((p) => p.id === initialPdfId);
      setCurrentPage(initialPdfPage || target?.lastReadPage || 1);
    } else if (initialMode) {
      setMode(initialMode);
    }
  }, [initialPdfId, initialPdfPage, initialMode]);

  // Persist reading progress whenever the student views a page in PDF mode
  useEffect(() => {
    if (mode !== 'pdf' || !activePdf) return;
    const key = `${activePdf.id}:${currentPage}`;
    const alreadyRecorded =
      activePdf.pagesRead?.includes(currentPage) && activePdf.lastReadPage === currentPage;
    if (alreadyRecorded || lastTrackedRef.current === key) return;
    lastTrackedRef.current = key;
    onTrackPdfProgress(activePdf.id, currentPage).catch(() => {
      // ignore transient network error
    });
  }, [mode, activePdf, currentPage, onTrackPdfProgress]);

  // Stop speech synthesis on unmount or switching PDFs
  useEffect(() => {
    return () => {
      speechAbortRef.current = true;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Render real PDF onto <canvas> via pdfjs-dist
  useEffect(() => {
    if (mode !== 'pdf' || !activePdf || pdfViewMode !== 'canvas') return;
    let cancelled = false;

    async function renderPdfPage() {
      setPdfRenderError('');
      try {
        const uploadedBytes = uploadedPdfBytesMap[activePdf.id];
        let loadingTask;
        if (uploadedBytes) {
          loadingTask = pdfjsLib.getDocument({ data: uploadedBytes.slice() });
        } else if (activePdf.pdfUrl) {
          loadingTask = pdfjsLib.getDocument({ url: activePdf.pdfUrl });
        } else {
          setTotalPages(activePdf.sections.length);
          setPdfViewMode('text');
          return;
        }

        const pdfDoc = await loadingTask.promise;
        if (cancelled) return;
        setTotalPages(pdfDoc.numPages);
        const safePage = Math.min(Math.max(1, currentPage), pdfDoc.numPages);
        const page = await pdfDoc.getPage(safePage);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;

        const viewport = page.getViewport({ scale: 1.35 });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport, canvas }).promise;
      } catch (err) {
        if (!cancelled) {
          setPdfRenderError(
            err instanceof Error ? err.message : 'Unable to render PDF page preview.'
          );
        }
      }
    }

    renderPdfPage();
    return () => {
      cancelled = true;
    };
  }, [mode, activePdf, currentPage, pdfViewMode, uploadedPdfBytesMap]);

  // Sync studio audio playback speed
  useEffect(() => {
    if (studioAudioRef.current) {
      studioAudioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed, generatedAudioUrl]);

  // Simulated lecture timer for curated video chapters
  useEffect(() => {
    if (!videoPlaying || mode !== 'video' || !activeVideo || localVideos[activeVideo.id]) return;
    const interval = window.setInterval(() => {
      setVideoTimeSec((prev) => {
        const next = prev + videoSpeed;
        if (next >= activeVideo.durationSec) {
          setVideoPlaying(false);
          return activeVideo.durationSec;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [videoPlaying, mode, activeVideo, videoSpeed, localVideos]);

  // Simulated lecture timer for direct inline explanatory video inside PDF viewer
  useEffect(() => {
    if (!inlineVideoPlaying || mode !== 'pdf' || !inlineVideo || localVideos[inlineVideo.id]) return;
    const interval = window.setInterval(() => {
      setInlineVideoTimeSec((prev) => {
        const next = prev + inlineVideoSpeed;
        if (next >= inlineVideo.durationSec) {
          setInlineVideoPlaying(false);
          return inlineVideo.durationSec;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [inlineVideoPlaying, mode, inlineVideo, inlineVideoSpeed, localVideos]);

  // Populate relevant explanatory video results when active PDF changes
  useEffect(() => {
    if (mode !== 'pdf' || !activePdf) return;
    const recommended = videos.find(
      (v) => v.id === activePdf.recommendedVideoId || v.course === activePdf.course
    );
    const fallbackList = (recommended
      ? [recommended, ...videos.filter((v) => v.id !== recommended.id)]
      : videos
    ).map((v) => ({
      video: v,
      matchedChapter: v.chapters[0],
      score: v.course === activePdf.course ? 10 : 1,
    }));
    setPdfVideoResults(fallbackList);
    setInlineVideoPlaying(false);
    setInlineVideoId(null);
    setPdfVideoQuery('');
  }, [mode, activePdf, videos]);

  const handleSearchPdfVideos = async (overrideQuery?: string) => {
    const q = (overrideQuery !== undefined ? overrideQuery : pdfVideoQuery).trim();
    if (overrideQuery !== undefined) {
      setPdfVideoQuery(overrideQuery);
    }
    setSearchingPdfVideos(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (activePdf?.course && !q) params.set('course', activePdf.course);
      const res = await fetch(`/api/materials/videos/search?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPdfVideoResults(data.results || []);
        return;
      }
    } catch {
      // fallback to client filtering below
    } finally {
      setSearchingPdfVideos(false);
    }

    const lower = q.toLowerCase();
    const matched = videos
      .map((v) => {
        const chapterMatch =
          v.chapters.find((c) =>
            `${c.title} ${c.summary} ${c.keyFormula || ''}`.toLowerCase().includes(lower)
          ) || v.chapters[0];
        const hit =
          !lower ||
          `${v.title} ${v.course} ${v.subject} ${v.description} ${v.transcript}`
            .toLowerCase()
            .includes(lower);
        return { video: v, matchedChapter: chapterMatch, score: hit ? 5 : 0 };
      })
      .filter((item) => item.score > 0 || !lower);
    setPdfVideoResults(matched);
  };

  const handleWatchVideoInPdf = (video: VideoLecture, startSec = 0) => {
    setInlineVideoId(video.id);
    setInlineVideoTimeSec(startSec);
    setInlineVideoPlaying(true);
  };

  const stopBrowserSpeech = () => {
    speechAbortRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeechPlaying(false);
    setSpeechPaused(false);
    setActiveSentenceIdx(-1);
  };

  const getTargetText = (): string => {
    if (customAudioText) return customAudioText.text;
    if (!activePdf) return '';
    if (audioScope === 'page') {
      const sec = activePdf.sections.find((s) => s.page === currentPage) || activePdf.sections[0];
      return sec ? `${sec.heading}. ${sec.content}` : '';
    }
    return activePdf.sections.map((s) => `${s.heading}. ${s.content}`).join('\n\n');
  };

  const handleSendSeminarToAudio = async (seminar: RigorousSeminar) => {
    const brief = [
      `${seminar.course}: ${seminar.title}.`,
      seminar.abstract,
      ...seminar.formalFramework.map((f) => `${f.heading}. ${f.statement}`),
    ].join('\n\n');
    setCustomAudioText({ title: `${seminar.course} Seminar Brief`, text: brief });
    setMode('pdf');
    setGeneratedAudioUrl(null);
    setGeneratedScript('');
  };

  const targetSentences = getTargetText()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const handleUploadRealPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    setPdfRenderError('');
    try {
      const arrayBuffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);
      const pdfDoc = await pdfjsLib.getDocument({ data: uint8.slice() }).promise;
      const sections: { page: number; heading: string; content: string }[] = [];

      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const textContent = await page.getTextContent();
        const rawText = textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        sections.push({
          page: i,
          heading: `Page ${i}`,
          content: rawText || '(No selectable text found on this page.)',
        });
      }

      const created = await onUploadPdfMaterial({
        title: file.name.replace(/\.pdf$/i, ''),
        course: 'UPLOADED PDF',
        subject: 'Study Material',
        pagesCount: pdfDoc.numPages,
        sections,
      });

      setUploadedPdfBytesMap((prev) => ({ ...prev, [created.id]: uint8 }));
      setSelectedPdfId(created.id);
      setCurrentPage(1);
      setTotalPages(pdfDoc.numPages);
      setPdfViewMode('canvas');
      setGeneratedAudioUrl(null);
      setGeneratedScript('');
    } catch (err) {
      setPdfRenderError(err instanceof Error ? err.message : 'Failed to parse PDF file.');
    } finally {
      setUploadingPdf(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  const handleGenerateStudioAudio = async () => {
    if (!activePdf) return;
    const text = getTargetText();
    if (!text.trim()) return;

    stopBrowserSpeech();
    setConvertingAudio(true);
    setAudioError('');
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceName,
          mode: narrationMode,
          materialId: activePdf.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Audio conversion failed');
      }
      const audioSrc = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      setGeneratedAudioUrl(audioSrc);
      setGeneratedScript(data.script || text);
      onAudioConverted();
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Unable to generate studio audio.');
    } finally {
      setConvertingAudio(false);
    }
  };

  const handleStartBrowserSpeech = () => {
    if (!('speechSynthesis' in window)) {
      setAudioError('Browser speech synthesis is unavailable here. Use Studio Audio conversion.');
      return;
    }
    if (speechPaused) {
      window.speechSynthesis.resume();
      setSpeechPaused(false);
      setSpeechPlaying(true);
      return;
    }

    stopBrowserSpeech();
    speechAbortRef.current = false;
    setAudioError('');
    const sentences = targetSentences;
    if (sentences.length === 0) return;

    let idx = 0;
    setSpeechPlaying(true);

    const speakNext = () => {
      if (speechAbortRef.current || idx >= sentences.length) {
        setSpeechPlaying(false);
        setSpeechPaused(false);
        setActiveSentenceIdx(-1);
        return;
      }
      setActiveSentenceIdx(idx);
      const utterance = new SpeechSynthesisUtterance(sentences[idx]);
      utterance.rate = playbackSpeed;
      utterance.onend = () => {
        idx += 1;
        speakNext();
      };
      utterance.onerror = () => {
        setSpeechPlaying(false);
        setActiveSentenceIdx(-1);
      };
      window.speechSynthesis.speak(utterance);
    };

    speakNext();
  };

  const handlePauseBrowserSpeech = () => {
    if ('speechSynthesis' in window && speechPlaying) {
      window.speechSynthesis.pause();
      setSpeechPaused(true);
      setSpeechPlaying(false);
    }
  };

  const handleUploadLocalVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeVideo) return;
    const objectUrl = URL.createObjectURL(file);
    setLocalVideos((prev) => ({ ...prev, [activeVideo.id]: objectUrl }));
    if (localVideoInputRef.current) localVideoInputRef.current.value = '';
  };

  const activeChapter =
    activeVideo?.chapters.find(
      (ch) => videoTimeSec >= ch.startSec && videoTimeSec < ch.endSec
    ) || activeVideo?.chapters[0];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Academic Seminars, Course PDFs & Lecture Archive
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 max-w-2xl">
            Work through honours-level theorems and problem sets, convert course PDFs into spoken audio, or review chaptered video lectures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setMode('seminars')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'seminars'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Rigorous Seminars ({seminars.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('pdf')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'pdf'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            PDF & Audio Studio ({pdfs.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('video')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'video'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Video Lectures ({videos.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('music')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'music'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {isAuthenticated ? (
              <Music className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            Music Lab
          </button>
        </div>
      </div>

      {mode === 'seminars' ? (
        <RigorousSeminarsSection
          seminars={seminars}
          onToggleMastered={onToggleSeminarMastered}
          onMarkProblemSolved={onMarkSeminarProblemSolved}
          onSendSeminarToAudio={handleSendSeminarToAudio}
        />
      ) : mode === 'music' ? (
        <MusicLabView
          isAuthenticated={isAuthenticated}
          currentUser={currentUser}
          registeredStudents={registeredStudents}
          compositions={musicCompositions}
          drills={musicDrills}
          onStudentLogin={onStudentLogin}
          onStudentLogout={onStudentLogout}
          onSaveComposition={onSaveComposition}
          onDeleteComposition={onDeleteComposition}
          onSolveDrill={onSolveDrill}
        />
      ) : mode === 'pdf' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* PDF List & Upload */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="bg-white border border-stone-200 rounded-lg p-4">
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf"
                onChange={handleUploadRealPdf}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPdf}
                onClick={() => pdfInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-60 rounded-lg transition-colors"
              >
                {uploadingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                {uploadingPdf ? 'Extracting PDF...' : 'Upload PDF to Convert'}
              </button>
              <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">
                Supports any multi-page syllabus, lecture slides, or research paper PDF.
              </p>
            </div>

            <div className="space-y-2.5">
              {pdfs.map((pdf) => {
                const selected = activePdf?.id === pdf.id;
                return (
                  <button
                    key={pdf.id}
                    type="button"
                    onClick={() => {
                      stopBrowserSpeech();
                      setCustomAudioText(null);
                      setSelectedPdfId(pdf.id);
                      setCurrentPage(pdf.lastReadPage || 1);
                      setGeneratedAudioUrl(null);
                      setGeneratedScript('');
                    }}
                    className={`w-full text-left p-4 rounded-lg border transition-colors ${
                      selected
                        ? 'bg-white border-[#1B365D] ring-1 ring-[#1B365D]'
                        : 'bg-white border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono-tabular">{pdf.course}</span>
                      <span className="tabular-nums">
                        {pdf.pagesRead?.length || 0} / {pdf.pagesCount} pages
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900">{pdf.title}</div>
                    <div className="mt-2.5 h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          pdf.readingPercent >= 100 ? 'bg-emerald-600' : 'bg-[#1B365D]'
                        }`}
                        style={{ width: `${pdf.readingPercent || 0}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                      <span className="truncate">{pdf.author}</span>
                      <span className="font-mono-tabular font-medium text-stone-700 shrink-0">
                        {pdf.completed ? '100% · Completed' : `${pdf.readingPercent || 0}% read`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Center PDF Viewer */}
          {activePdf && (
            <section className="lg:col-span-5 bg-white border border-stone-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="text-xs text-slate-500 font-mono-tabular">
                    {activePdf.course} · {activePdf.subject}
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{activePdf.title}</h2>
                </div>

                <button
                  type="button"
                  onClick={() => onTogglePdfComplete(activePdf.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    activePdf.completed
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {activePdf.completed ? 'Completed' : 'Mark Read'}
                </button>
              </div>

              <div className="px-3.5 py-2.5 bg-[#FAF9F6] border border-stone-200 rounded-md space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600 font-medium">
                    Reading Progress · {activePdf.pagesRead?.length || 0} of {activePdf.pagesCount} pages read
                  </span>
                  <span className="font-mono-tabular font-semibold text-stone-900">
                    {activePdf.readingPercent || 0}%
                  </span>
                </div>
                <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      (activePdf.readingPercent || 0) >= 100 ? 'bg-emerald-600' : 'bg-[#1B365D]'
                    }`}
                    style={{ width: `${activePdf.readingPercent || 0}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPdfViewMode('canvas')}
                    className={`px-3 py-1 text-xs font-medium rounded-md ${
                      pdfViewMode === 'canvas' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    PDF Page
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfViewMode('text')}
                    className={`px-3 py-1 text-xs font-medium rounded-md ${
                      pdfViewMode === 'text' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Transcript View
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                    className="p-1.5 border border-stone-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono-tabular text-xs text-slate-700">
                    Page {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                    className="p-1.5 border border-stone-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {pdfRenderError && (
                <div className="p-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
                  {pdfRenderError}
                </div>
              )}

              {pdfViewMode === 'canvas' ? (
                <div className="bg-slate-100 border border-stone-200 rounded-lg overflow-auto max-h-[560px] flex justify-center p-3">
                  <canvas ref={canvasRef} className="max-w-full h-auto shadow-xs bg-white" />
                </div>
              ) : (
                <div className="bg-slate-50 border border-stone-200 rounded-lg p-5 max-h-[560px] overflow-y-auto space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    {(activePdf.sections.find((s) => s.page === currentPage) || activePdf.sections[0])?.heading}
                  </h3>
                  <div className="text-sm text-slate-700 leading-relaxed space-y-1">
                    {targetSentences.map((sentence, idx) => (
                      <span
                        key={idx}
                        className={`inline transition-colors ${
                          activeSentenceIdx === idx
                            ? 'bg-blue-100 text-blue-950 rounded px-0.5'
                            : ''
                        }`}
                      >
                        {sentence}{' '}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* In-PDF Explanatory Video Search & Direct Inline Player */}
              <div className="pt-4 border-t border-stone-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-[#1B365D]" />
                      Explanatory Video Search & Direct Player
                    </h3>
                    <p className="text-xs text-stone-500">
                      Find a concept walkthrough for difficult sections and watch it directly inside this PDF view.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const sec =
                        activePdf.sections.find((s) => s.page === currentPage) ||
                        activePdf.sections[0];
                      const keyword = sec?.heading
                        .replace(/^\d+\.\s*/, '')
                        .split(/[&,]/)[0]
                        .trim();
                      handleSearchPdfVideos(keyword || activePdf.course);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold text-[#1B365D] bg-[#FAF9F6] border border-stone-200 hover:border-[#1B365D] rounded-md whitespace-nowrap"
                  >
                    Match Page {currentPage}
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSearchPdfVideos();
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={pdfVideoQuery}
                      onChange={(e) => setPdfVideoQuery(e.target.value)}
                      placeholder="Search explanatory videos (e.g., NMDA, ATP synthase, Dijkstra, yield curve)..."
                      className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAF9F6] border border-stone-200 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1B365D] focus:bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searchingPdfVideos}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-60 rounded-md whitespace-nowrap"
                  >
                    {searchingPdfVideos ? 'Searching...' : 'Search Video'}
                  </button>
                </form>

                {inlineVideo && (
                  <div className="bg-slate-950 text-white rounded-lg overflow-hidden border border-stone-300">
                    {localVideos[inlineVideo.id] ? (
                      <video
                        src={localVideos[inlineVideo.id]}
                        controls
                        className="w-full aspect-video bg-black"
                      />
                    ) : (
                      <div className="relative p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[11px] font-mono-tabular text-blue-300">
                              {inlineVideo.course} · {inlineVideo.instructor} · Direct PDF Player
                            </div>
                            <h4 className="text-sm font-bold text-white truncate">
                              {inlineVideo.title}
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setInlineVideoPlaying(false);
                              setInlineVideoId(null);
                            }}
                            aria-label="Close inline video"
                            className="p-1 text-slate-300 hover:text-white rounded"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {(() => {
                          const ch =
                            inlineVideo.chapters.find(
                              (c) =>
                                inlineVideoTimeSec >= c.startSec &&
                                inlineVideoTimeSec < c.endSec
                            ) || inlineVideo.chapters[0];
                          return (
                            <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-md space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-blue-300">
                                <span>{ch.title}</span>
                                <span>
                                  {formatSec(inlineVideoTimeSec)} / {formatSec(inlineVideo.durationSec)}
                                </span>
                              </div>
                              <p className="text-xs text-slate-200 leading-relaxed">{ch.summary}</p>
                              {ch.keyFormula && (
                                <div className="inline-block font-mono-tabular text-[11px] bg-slate-950 border border-slate-700 px-2.5 py-1 rounded text-blue-200">
                                  {ch.keyFormula}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        <input
                          type="range"
                          min={0}
                          max={inlineVideo.durationSec}
                          value={inlineVideoTimeSec}
                          onChange={(e) => setInlineVideoTimeSec(Number(e.target.value))}
                          aria-label="Inline video scrubber"
                          className="w-full accent-blue-500"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setInlineVideoPlaying((p) => !p)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-white hover:bg-slate-100 rounded-md"
                            >
                              {inlineVideoPlaying ? (
                                <>
                                  <Pause className="w-3.5 h-3.5" />
                                  Pause
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5" />
                                  Play
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setInlineVideoSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))
                              }
                              className="px-2 py-1.5 text-xs font-mono-tabular text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md"
                            >
                              {inlineVideoSpeed}x
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleVideoComplete(inlineVideo.id)}
                            className="text-xs font-medium text-emerald-300 hover:text-emerald-200"
                          >
                            {inlineVideo.completed ? 'Completed' : 'Mark Video Done'}
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {inlineVideo.chapters.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setInlineVideoTimeSec(c.startSec);
                                setInlineVideoPlaying(true);
                              }}
                              className="px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-mono-tabular"
                            >
                              {formatSec(c.startSec)} · {c.title.replace(/^\d+\.\s*/, '')}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {pdfVideoResults.length === 0 ? (
                    <div className="p-3 text-xs text-stone-500 bg-[#FAF9F6] border border-stone-200 rounded-md">
                      No matching explanatory lectures found. Try another keyword or switch to the Video Lectures tab to load a local file.
                    </div>
                  ) : (
                    pdfVideoResults.map(({ video, matchedChapter }) => {
                      const isWatching = inlineVideoId === video.id;
                      return (
                        <div
                          key={video.id}
                          className={`p-3 rounded-md border flex items-center justify-between gap-3 ${
                            isWatching
                              ? 'bg-blue-50/60 border-[#1B365D]'
                              : 'bg-[#FAF9F6] border-stone-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-mono-tabular text-stone-500">
                              {video.course} · {formatSec(matchedChapter?.startSec || 0)} ·{' '}
                              {matchedChapter?.title}
                            </div>
                            <div className="text-xs font-bold text-stone-900 truncate">
                              {video.title}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleWatchVideoInPdf(video, matchedChapter?.startSec || 0)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-md whitespace-nowrap shrink-0"
                          >
                            <Play className="w-3 h-3" />
                            {isWatching ? 'Playing' : 'Watch in PDF'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Right Efficient PDF-to-Audio Converter Studio */}
          {activePdf && (
            <aside className="lg:col-span-4 bg-white border border-stone-200 rounded-lg p-5 space-y-5">
              <div className="pb-4 border-b border-stone-100 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-[#1B365D]" />
                    PDF-to-Audio Studio
                  </h2>
                  <p className="mt-1 text-xs text-stone-600">
                    Convert this PDF or seminar brief into studio WAV audio or play instantly with live sentence sync.
                  </p>
                </div>
              </div>

              {customAudioText && (
                <div className="p-3 bg-[#FAF9F6] border border-stone-200 rounded-md flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-stone-500">Active Source: </span>
                    <span className="font-semibold text-stone-900 truncate">
                      {customAudioText.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomAudioText(null)}
                    className="text-xs font-semibold text-[#1B365D] hover:underline whitespace-nowrap shrink-0"
                  >
                    Switch to PDF
                  </button>
                </div>
              )}

              {/* Scope & Style Controls */}
              <div className="space-y-3">
                {!customAudioText && (
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Source Range
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setAudioScope('page')}
                      className={`py-1.5 text-xs font-medium rounded-md ${
                        audioScope === 'page' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Current Page ({currentPage})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAudioScope('full')}
                      className={`py-1.5 text-xs font-medium rounded-md ${
                        audioScope === 'full' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Full PDF ({activePdf.sections.length}p)
                    </button>
                  </div>
                </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Narration Format
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setNarrationMode('verbatim')}
                      className={`py-1.5 text-xs font-medium rounded-md ${
                        narrationMode === 'verbatim'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Read Verbatim
                    </button>
                    <button
                      type="button"
                      onClick={() => setNarrationMode('lecture-summary')}
                      className={`py-1.5 text-xs font-medium rounded-md ${
                        narrationMode === 'lecture-summary'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Spoken Study Brief
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Narrator Voice
                    </label>
                    <select
                      value={voiceName}
                      onChange={(e) => setVoiceName(e.target.value as VoiceName)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600"
                    >
                      <option value="Kore">Kore (Clear Alto)</option>
                      <option value="Puck">Puck (Bright Tenor)</option>
                      <option value="Charon">Charon (Deep Baritone)</option>
                      <option value="Fenrir">Fenrir (Crisp Lecture)</option>
                      <option value="Zephyr">Zephyr (Warm Neutral)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Speed ({playbackSpeed.toFixed(2)}x)
                    </label>
                    <input
                      type="range"
                      min={0.75}
                      max={2.0}
                      step={0.25}
                      value={playbackSpeed}
                      onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                      className="w-full mt-2 accent-[#1B365D]"
                    />
                  </div>
                </div>
              </div>

              {/* Action 1: High-Fidelity Studio WAV Conversion */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <button
                  type="button"
                  disabled={convertingAudio}
                  onClick={handleGenerateStudioAudio}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-60 rounded-lg transition-colors"
                >
                  {convertingAudio ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  {convertingAudio
                    ? 'Synthesizing Studio Audio...'
                    : customAudioText
                      ? `Convert ${customAudioText.title} to WAV`
                      : 'Convert PDF to Downloadable WAV'}
                </button>

                {audioError && (
                  <div className="p-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg leading-relaxed">
                    {audioError}
                  </div>
                )}

                {generatedAudioUrl && (
                  <div className="p-3.5 bg-slate-50 border border-stone-200 rounded-lg space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        Studio Audio Ready ({voiceName})
                      </span>
                      <a
                        href={generatedAudioUrl}
                        download={`${activePdf.title.toLowerCase().replace(/\s+/g, '-')}.wav`}
                        className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download .wav
                      </a>
                    </div>
                    <audio
                      ref={studioAudioRef}
                      controls
                      src={generatedAudioUrl}
                      className="w-full h-9"
                    />
                    {generatedScript && narrationMode === 'lecture-summary' && (
                      <div className="pt-2 border-t border-stone-200">
                        <div className="text-[11px] font-semibold text-slate-700">
                          Spoken Study Script
                        </div>
                        <p className="mt-1 text-xs text-slate-600 max-h-28 overflow-y-auto leading-relaxed">
                          {generatedScript}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action 2: Zero-Latency Browser Speech Playback */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    Instant Browser Narration
                  </span>
                  <span className="text-[11px] text-slate-500">Zero wait · Works offline</span>
                </div>
                <div className="flex items-center gap-2">
                  {!speechPlaying ? (
                    <button
                      type="button"
                      onClick={handleStartBrowserSpeech}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {speechPaused ? 'Resume' : 'Listen Now'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePauseBrowserSpeech}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={stopBrowserSpeech}
                    disabled={!speechPlaying && !speechPaused}
                    className="px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg inline-flex items-center gap-1"
                  >
                    <Square className="w-3 h-3" />
                    Stop
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      ) : (
        /* Video Lectures View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 space-y-3">
            {videos.map((vid) => {
              const selected = activeVideo?.id === vid.id;
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => {
                    setSelectedVideoId(vid.id);
                    setVideoPlaying(false);
                    setVideoTimeSec(0);
                  }}
                  className={`w-full text-left bg-white border rounded-lg overflow-hidden transition-colors ${
                    selected
                      ? 'border-[#1B365D] ring-1 ring-[#1B365D]'
                      : 'border-stone-200 hover:border-slate-300'
                  }`}
                >
                  <div className="relative h-32 bg-slate-900">
                    <img
                      src={vid.coverImage}
                      alt={vid.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white">
                      <span className="font-mono-tabular">{vid.course}</span>
                      <span className="font-mono-tabular">{formatSec(vid.durationSec)}</span>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-sm font-bold text-slate-900">{vid.title}</div>
                    <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                      <span>{vid.instructor}</span>
                      {vid.completed && (
                        <span className="text-emerald-700 font-medium">Completed</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          {activeVideo && (
            <section className="lg:col-span-8 bg-white border border-stone-200 rounded-lg overflow-hidden">
              {/* Lecture Stage */}
              {localVideos[activeVideo.id] ? (
                <video
                  ref={htmlVideoRef}
                  src={localVideos[activeVideo.id]}
                  controls
                  className="w-full aspect-video bg-slate-950"
                />
              ) : (
                <div className="relative aspect-video bg-slate-950 text-white overflow-hidden">
                  <img
                    src={activeVideo.coverImage}
                    alt={activeVideo.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-35"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/30 p-6 sm:p-8 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="font-mono-tabular">
                        {activeVideo.course} · {activeVideo.instructor}
                      </span>
                      <span className="font-mono-tabular">
                        {formatSec(videoTimeSec)} / {formatSec(activeVideo.durationSec)}
                      </span>
                    </div>

                    {activeChapter && (
                      <div className="max-w-2xl space-y-3">
                        <div className="text-xs font-mono-tabular text-blue-300">
                          Current Chapter · {formatSec(activeChapter.startSec)} –{' '}
                          {formatSec(activeChapter.endSec)}
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                          {activeChapter.title}
                        </h2>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {activeChapter.summary}
                        </p>
                        {activeChapter.keyFormula && (
                          <div className="inline-block font-mono-tabular text-xs bg-slate-900/90 border border-slate-700 px-3 py-1.5 rounded-md text-blue-200">
                            {activeChapter.keyFormula}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <input
                        type="range"
                        min={0}
                        max={activeVideo.durationSec}
                        value={videoTimeSec}
                        onChange={(e) => setVideoTimeSec(Number(e.target.value))}
                        aria-label="Lecture progress scrubber"
                        className="w-full accent-blue-500"
                      />
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setVideoPlaying((p) => !p)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-slate-950 bg-white hover:bg-slate-100 rounded-md"
                          >
                            {videoPlaying ? (
                              <>
                                <Pause className="w-3.5 h-3.5" />
                                Pause
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5" />
                                Play Lecture
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setVideoSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))
                            }
                            className="px-2.5 py-1.5 text-xs font-mono-tabular text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md"
                          >
                            {videoSpeed}x
                          </button>
                        </div>

                        <div>
                          <input
                            ref={localVideoInputRef}
                            type="file"
                            accept="video/*"
                            onChange={handleUploadLocalVideo}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => localVideoInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            Load Local MP4
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{activeVideo.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{activeVideo.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleVideoComplete(activeVideo.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                      activeVideo.completed
                        ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-[#1B365D] text-white hover:bg-[#132744]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {activeVideo.completed ? 'Lecture Completed' : 'Mark Completed'}
                  </button>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Timestamped Chapters</h4>
                  <div className="mt-3 divide-y divide-slate-100 border border-stone-200 rounded-lg">
                    {activeVideo.chapters.map((ch) => {
                      const isCurrent = activeChapter?.id === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            setVideoTimeSec(ch.startSec);
                            setVideoPlaying(true);
                          }}
                          className={`w-full text-left px-4 py-3 flex items-start justify-between gap-4 transition-colors ${
                            isCurrent ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold text-slate-900">{ch.title}</div>
                            <div className="mt-0.5 text-xs text-slate-600">{ch.summary}</div>
                          </div>
                          <span className="font-mono-tabular text-xs text-blue-700 shrink-0">
                            {formatSec(ch.startSec)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-sm font-semibold text-slate-900">Lecture Transcript</h4>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                    {activeVideo.transcript}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
