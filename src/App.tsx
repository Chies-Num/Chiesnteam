import { useCallback, useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { StudyFeedView } from './components/StudyFeedView';
import { ShareNoteModal } from './components/ShareNoteModal';
import { ProjectsView } from './components/ProjectsView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { ProgressDashboardView } from './components/ProgressDashboardView';
import { LibraryView } from './components/LibraryView';
import { StudentMessagesDrawer } from './components/StudentMessagesDrawer';
import { StudentAuthModal } from './components/StudentAuthModal';
import type { AppState, NavTab, PdfMaterial, TaskStatus } from './types';

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [shareNoteOpen, setShareNoteOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [libraryMode, setLibraryMode] = useState<'seminars' | 'pdf' | 'video' | 'music'>('seminars');
  const [focusedPdfId, setFocusedPdfId] = useState<string | null>(null);
  const [focusedPdfPage, setFocusedPdfPage] = useState<number | null>(null);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load workspace data.');
      const data = (await res.json()) as AppState;
      setState(data);
      setActiveConversationId((prev) => prev || data.conversations[0]?.id || '');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to Scholaria server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const handlePublishNote = async (payload: {
    title: string;
    course: string;
    subject: string;
    summary: string;
    body: string;
    keyTakeaways: string[];
    attachedMaterialTitle?: string;
  }) => {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to publish study note.');
    const data = await res.json();
    setState((prev) =>
      prev
        ? { ...prev, notes: [data.note, ...prev.notes], progress: data.progress }
        : prev
    );
  };

  const handleLikeNote = async (noteId: string) => {
    const res = await fetch(`/api/notes/${noteId}/like`, { method: 'POST' });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? { ...prev, notes: prev.notes.map((n) => (n.id === noteId ? updated : n)) }
        : prev
    );
  };

  const handleBookmarkNote = async (noteId: string) => {
    const res = await fetch(`/api/notes/${noteId}/bookmark`, { method: 'POST' });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? { ...prev, notes: prev.notes.map((n) => (n.id === noteId ? updated : n)) }
        : prev
    );
  };

  const handleAddComment = async (noteId: string, content: string) => {
    const res = await fetch(`/api/notes/${noteId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? { ...prev, notes: prev.notes.map((n) => (n.id === noteId ? updated : n)) }
        : prev
    );
  };

  const handleCreateProject = async (payload: {
    title: string;
    course: string;
    discipline: string;
    description: string;
    targetDate: string;
  }) => {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return;
    const created = await res.json();
    setState((prev) => (prev ? { ...prev, projects: [created, ...prev.projects] } : prev));
  };

  const handleToggleJoinProject = async (projectId: string) => {
    const res = await fetch(`/api/projects/${projectId}/join`, { method: 'POST' });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? { ...prev, projects: prev.projects.map((p) => (p.id === projectId ? updated : p)) }
        : prev
    );
  };

  const handleAddTask = async (projectId: string, title: string, dueDate: string) => {
    const res = await fetch(`/api/projects/${projectId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, dueDate }),
    });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? { ...prev, projects: prev.projects.map((p) => (p.id === projectId ? updated : p)) }
        : prev
    );
  };

  const handleUpdateTaskStatus = async (
    projectId: string,
    taskId: string,
    status: TaskStatus
  ) => {
    const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? { ...prev, projects: prev.projects.map((p) => (p.id === projectId ? updated : p)) }
        : prev
    );
  };

  const handlePostProjectUpdate = async (projectId: string, message: string) => {
    const res = await fetch(`/api/projects/${projectId}/updates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? { ...prev, projects: prev.projects.map((p) => (p.id === projectId ? updated : p)) }
        : prev
    );
  };

  const handleToggleScholarshipBookmark = async (id: string) => {
    const res = await fetch(`/api/opportunities/${id}/bookmark`, { method: 'POST' });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            scholarships: prev.scholarships.map((s) => (s.id === id ? updated : s)),
          }
        : prev
    );
  };

  const handleToggleScholarshipApplied = async (id: string) => {
    const res = await fetch(`/api/opportunities/${id}/apply`, { method: 'POST' });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            scholarships: prev.scholarships.map((s) => (s.id === id ? updated : s)),
          }
        : prev
    );
  };

  const handleToggleGoal = async (goalId: string) => {
    const res = await fetch(`/api/progress/goals/${goalId}`, { method: 'PATCH' });
    if (!res.ok) return;
    const progress = await res.json();
    setState((prev) => (prev ? { ...prev, progress } : prev));
  };

  const handleAddGoal = async (title: string, category?: string, targetDay?: string) => {
    const res = await fetch('/api/progress/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, category, targetDay }),
    });
    if (!res.ok) return;
    const progress = await res.json();
    setState((prev) => (prev ? { ...prev, progress } : prev));
  };

  const handleDeleteGoal = async (goalId: string) => {
    const res = await fetch(`/api/progress/goals/${goalId}`, { method: 'DELETE' });
    if (!res.ok) return;
    const progress = await res.json();
    setState((prev) => (prev ? { ...prev, progress } : prev));
  };

  const handleUpdateWeeklyGoalHours = async (weeklyGoalHours: number) => {
    const res = await fetch('/api/progress/weekly-goal', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weeklyGoalHours }),
    });
    if (!res.ok) return;
    const progress = await res.json();
    setState((prev) => (prev ? { ...prev, progress } : prev));
  };

  const handleLogStudyHours = async (hours: number, day: string) => {
    const res = await fetch('/api/progress/hours', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hours, day }),
    });
    if (!res.ok) return;
    const progress = await res.json();
    setState((prev) => (prev ? { ...prev, progress } : prev));
  };

  const handleUploadPdfMaterial = async (payload: {
    title: string;
    course: string;
    subject: string;
    pagesCount: number;
    sections: { page: number; heading: string; content: string }[];
  }): Promise<PdfMaterial> => {
    const res = await fetch('/api/materials/pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to save uploaded PDF.');
    const created = (await res.json()) as PdfMaterial;
    setState((prev) =>
      prev
        ? {
            ...prev,
            pdfMaterials: [created, ...prev.pdfMaterials],
            progress: {
              ...prev.progress,
              totalPagesRead:
                prev.progress.totalPagesRead + (created.pagesRead?.length || 1),
            },
          }
        : prev
    );
    return created;
  };

  const handleTrackPdfProgress = useCallback(async (pdfId: string, page: number) => {
    const res = await fetch(`/api/materials/pdfs/${pdfId}/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            pdfMaterials: prev.pdfMaterials.map((p) => (p.id === pdfId ? data.pdf : p)),
            progress: data.progress,
          }
        : prev
    );
  }, []);

  const handleTogglePdfComplete = async (id: string) => {
    const res = await fetch(`/api/materials/pdfs/${id}/complete`, { method: 'POST' });
    if (!res.ok) return;
    const data = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            pdfMaterials: prev.pdfMaterials.map((p) => (p.id === id ? data.pdf : p)),
            progress: data.progress,
          }
        : prev
    );
  };

  const handleToggleVideoComplete = async (id: string) => {
    const res = await fetch(`/api/materials/videos/${id}/complete`, { method: 'POST' });
    if (!res.ok) return;
    const data = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            videoLectures: prev.videoLectures.map((v) => (v.id === id ? data.video : v)),
            progress: data.progress,
          }
        : prev
    );
  };

  const handleOpenMessages = async (convId?: string) => {
    if (convId) {
      setActiveConversationId(convId);
      const res = await fetch(`/api/conversations/${convId}/read`, { method: 'POST' });
      if (res.ok) {
        const updated = await res.json();
        setState((prev) =>
          prev
            ? {
                ...prev,
                conversations: prev.conversations.map((c) => (c.id === convId ? updated : c)),
              }
            : prev
        );
      }
    }
    setMessagesOpen(true);
  };

  const handleMessagePeer = async (peerId: string) => {
    const res = await fetch('/api/conversations/dm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ peerId }),
    });
    if (!res.ok) {
      setMessagesOpen(true);
      return;
    }
    const conv = await res.json();
    setState((prev) => {
      if (!prev) return prev;
      const exists = prev.conversations.some((c) => c.id === conv.id);
      return {
        ...prev,
        conversations: exists
          ? prev.conversations.map((c) => (c.id === conv.id ? conv : c))
          : [conv, ...prev.conversations],
      };
    });
    setActiveConversationId(conv.id);
    setMessagesOpen(true);
  };

  const handleSendMessage = async (
    convId: string,
    content: string,
    attachmentTitle?: string
  ) => {
    const res = await fetch(`/api/conversations/${convId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, attachmentTitle }),
    });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            conversations: prev.conversations.map((c) => (c.id === convId ? updated : c)),
          }
        : prev
    );
  };

  const handleToggleSeminarMastered = async (seminarId: string) => {
    const res = await fetch(`/api/seminars/${seminarId}/complete`, { method: 'POST' });
    if (!res.ok) return;
    const data = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            seminars: prev.seminars.map((s) => (s.id === seminarId ? data.seminar : s)),
            progress: data.progress,
          }
        : prev
    );
  };

  const handleMarkSeminarProblemSolved = async (seminarId: string, problemId: string) => {
    const res = await fetch(`/api/seminars/${seminarId}/problems/${problemId}/solve`, {
      method: 'POST',
    });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            seminars: prev.seminars.map((s) => (s.id === seminarId ? updated : s)),
          }
        : prev
    );
  };

  const handleStudentLogin = async (payload: {
    fullName: string;
    dateOfBirth: string;
    email: string;
    university: string;
    interest: string;
  }) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unable to sign in.');
    }
    setState((prev) =>
      prev
        ? {
            ...prev,
            isAuthenticated: data.isAuthenticated,
            currentUser: data.currentUser,
            registeredStudents: data.registeredStudents,
          }
        : prev
    );
  };

  const handleStudentLogout = async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (!res.ok) return;
    setState((prev) => (prev ? { ...prev, isAuthenticated: false } : prev));
  };

  const handleSaveComposition = async (payload: {
    title: string;
    bpm: number;
    waveform: 'sine' | 'triangle' | 'warm-organ';
    grid: boolean[][];
  }) => {
    const res = await fetch('/api/music-lab/compositions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'To use the music lab, you have to log in as a student.');
    }
    setState((prev) =>
      prev
        ? {
            ...prev,
            musicCompositions: [data.composition, ...prev.musicCompositions],
            progress: data.progress,
          }
        : prev
    );
  };

  const handleDeleteComposition = async (id: string) => {
    const res = await fetch(`/api/music-lab/compositions/${id}`, { method: 'DELETE' });
    if (!res.ok) return;
    const data = await res.json();
    setState((prev) =>
      prev ? { ...prev, musicCompositions: data.compositions } : prev
    );
  };

  const handleSolveDrill = async (drillId: string) => {
    const res = await fetch(`/api/music-lab/drills/${drillId}/solve`, { method: 'POST' });
    if (!res.ok) return;
    const updated = await res.json();
    setState((prev) =>
      prev
        ? {
            ...prev,
            musicDrills: prev.musicDrills.map((d) => (d.id === drillId ? updated : d)),
          }
        : prev
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm text-slate-500">Loading Scholaria workspace...</div>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-md text-center space-y-3">
          <h1 className="text-lg font-bold text-slate-900">Unable to load workspace</h1>
          <p className="text-sm text-slate-600">{error || 'Unknown error occurred.'}</p>
          <button
            type="button"
            onClick={fetchState}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5F0] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'library') {
            setFocusedPdfId(null);
            setFocusedPdfPage(null);
            setLibraryMode('seminars');
          }
          setActiveTab(tab);
        }}
        onOpenShareNote={() => setShareNoteOpen(true)}
      />

      <div className="flex-1">
        {activeTab === 'feed' && (
          <StudyFeedView
            isAuthenticated={state.isAuthenticated}
            currentUser={state.currentUser}
            peers={state.peers}
            conversations={state.conversations}
            notes={state.notes}
            projects={state.projects}
            scholarships={state.scholarships}
            pdfs={state.pdfMaterials}
            seminars={state.seminars}
            progress={state.progress}
            onLikeNote={handleLikeNote}
            onBookmarkNote={handleBookmarkNote}
            onAddComment={handleAddComment}
            onOpenShareNote={() => setShareNoteOpen(true)}
            onOpenPdfAudio={(pdfId) => {
              const targetId = pdfId || state.pdfMaterials[0]?.id || null;
              const targetPdf = state.pdfMaterials.find((p) => p.id === targetId);
              setFocusedPdfId(targetId);
              setFocusedPdfPage(targetPdf?.lastReadPage || 1);
              setLibraryMode('pdf');
              setActiveTab('library');
            }}
            onOpenSeminars={() => {
              setFocusedPdfId(null);
              setFocusedPdfPage(null);
              setLibraryMode('seminars');
              setActiveTab('library');
            }}
            onOpenMusicLab={() => {
              setFocusedPdfId(null);
              setFocusedPdfPage(null);
              setLibraryMode('music');
              setActiveTab('library');
            }}
            onNavigateTab={setActiveTab}
            onOpenMessages={handleOpenMessages}
            onMessageAuthor={handleMessagePeer}
            onOpenStudentAuth={() => setAuthModalOpen(true)}
            onStudentLogout={handleStudentLogout}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsView
            projects={state.projects}
            onCreateProject={handleCreateProject}
            onToggleJoin={handleToggleJoinProject}
            onAddTask={handleAddTask}
            onUpdateTaskStatus={handleUpdateTaskStatus}
            onPostUpdate={handlePostProjectUpdate}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            isAuthenticated={state.isAuthenticated}
            currentUser={state.currentUser}
            registeredStudents={state.registeredStudents}
            pdfs={state.pdfMaterials}
            videos={state.videoLectures}
            seminars={state.seminars}
            musicCompositions={state.musicCompositions}
            musicDrills={state.musicDrills}
            initialMode={libraryMode}
            initialPdfId={focusedPdfId}
            initialPdfPage={focusedPdfPage}
            onUploadPdfMaterial={handleUploadPdfMaterial}
            onTrackPdfProgress={handleTrackPdfProgress}
            onTogglePdfComplete={handleTogglePdfComplete}
            onToggleVideoComplete={handleToggleVideoComplete}
            onToggleSeminarMastered={handleToggleSeminarMastered}
            onMarkSeminarProblemSolved={handleMarkSeminarProblemSolved}
            onAudioConverted={fetchState}
            onStudentLogin={handleStudentLogin}
            onStudentLogout={handleStudentLogout}
            onSaveComposition={handleSaveComposition}
            onDeleteComposition={handleDeleteComposition}
            onSolveDrill={handleSolveDrill}
          />
        )}

        {activeTab === 'opportunities' && (
          <OpportunitiesView
            scholarships={state.scholarships}
            careerGuides={state.careerGuides}
            onToggleBookmark={handleToggleScholarshipBookmark}
            onToggleApplied={handleToggleScholarshipApplied}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressDashboardView
            isAuthenticated={state.isAuthenticated}
            currentUser={state.currentUser}
            registeredStudents={state.registeredStudents}
            pdfs={state.pdfMaterials}
            progress={state.progress}
            onToggleGoal={handleToggleGoal}
            onAddGoal={handleAddGoal}
            onDeleteGoal={handleDeleteGoal}
            onUpdateWeeklyGoalHours={handleUpdateWeeklyGoalHours}
            onLogStudyHours={handleLogStudyHours}
            onResumePdf={(pdfId, page) => {
              setFocusedPdfId(pdfId);
              setFocusedPdfPage(page);
              setLibraryMode('pdf');
              setActiveTab('library');
            }}
            onStudentLogin={handleStudentLogin}
            onStudentLogout={handleStudentLogout}
          />
        )}
      </div>

      <footer className="border-t border-stone-200 bg-[#FAF9F6] mt-12">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span>Scholaria · University Research & Learning Commons</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hover:text-stone-900 font-medium"
            >
              Student Sign-In
            </button>
            <button
              type="button"
              onClick={() => handleOpenMessages()}
              className="hover:text-stone-900 font-medium"
            >
              Student Messages
            </button>
            <button
              type="button"
              onClick={() => {
                setFocusedPdfId(null);
                setFocusedPdfPage(null);
                setLibraryMode('seminars');
                setActiveTab('library');
              }}
              className="hover:text-stone-900 font-medium"
            >
              Honours Seminars
            </button>
            <button
              type="button"
              onClick={() => {
                setFocusedPdfId(null);
                setFocusedPdfPage(null);
                setLibraryMode('pdf');
                setActiveTab('library');
              }}
              className="hover:text-stone-900 font-medium"
            >
              PDF Audio Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setFocusedPdfId(null);
                setFocusedPdfPage(null);
                setLibraryMode('music');
                setActiveTab('library');
              }}
              className="hover:text-stone-900 font-medium"
            >
              Music Lab
            </button>
          </div>
        </div>
      </footer>

      <ShareNoteModal
        isOpen={shareNoteOpen}
        pdfs={state.pdfMaterials}
        onClose={() => setShareNoteOpen(false)}
        onSubmit={handlePublishNote}
      />

      <StudentMessagesDrawer
        isOpen={messagesOpen}
        currentUser={state.currentUser}
        peers={state.peers}
        conversations={state.conversations}
        pdfs={state.pdfMaterials}
        activeConversationId={activeConversationId}
        onSelectConversation={handleOpenMessages}
        onStartDmWithPeer={handleMessagePeer}
        onSendMessage={handleSendMessage}
        onClose={() => setMessagesOpen(false)}
      />

      <StudentAuthModal
        isOpen={authModalOpen}
        currentUser={state.currentUser}
        registeredStudents={state.registeredStudents}
        onClose={() => setAuthModalOpen(false)}
        onLogin={handleStudentLogin}
      />
    </div>
  );
}
