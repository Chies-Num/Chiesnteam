import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  FileAudio,
  Headphones,
  Heart,
  MessageSquare,
  Music,
  Search,
  Send,
  Users,
} from 'lucide-react';
import type {
  Conversation,
  LearningProgress,
  NavTab,
  PdfMaterial,
  PeerStudent,
  RigorousSeminar,
  ScholarshipItem,
  StudentProfile,
  StudyNote,
  StudyProject,
} from '../types';

interface StudyFeedViewProps {
  isAuthenticated: boolean;
  currentUser: StudentProfile;
  peers: PeerStudent[];
  conversations: Conversation[];
  notes: StudyNote[];
  projects: StudyProject[];
  scholarships: ScholarshipItem[];
  pdfs: PdfMaterial[];
  seminars: RigorousSeminar[];
  progress: LearningProgress;
  onLikeNote: (noteId: string) => void;
  onBookmarkNote: (noteId: string) => void;
  onAddComment: (noteId: string, content: string) => Promise<void>;
  onOpenShareNote: () => void;
  onOpenPdfAudio: (pdfId?: string) => void;
  onOpenSeminars: () => void;
  onOpenMusicLab: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenMessages: (convId?: string) => void;
  onMessageAuthor: (authorId: string) => void;
  onOpenStudentAuth: () => void;
  onStudentLogout: () => void;
}

export const StudyFeedView: React.FC<StudyFeedViewProps> = ({
  isAuthenticated,
  currentUser,
  peers,
  conversations,
  notes,
  projects,
  scholarships,
  pdfs,
  seminars,
  progress,
  onLikeNote,
  onBookmarkNote,
  onAddComment,
  onOpenShareNote,
  onOpenPdfAudio,
  onOpenSeminars,
  onOpenMusicLab,
  onNavigateTab,
  onOpenMessages,
  onMessageAuthor,
  onOpenStudentAuth,
  onStudentLogout,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [submittingComment, setSubmittingComment] = useState<string | null>(null);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(notes.map((n) => n.subject)));
    return ['All', ...unique];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      const matchesSubject = subjectFilter === 'All' || note.subject === subjectFilter;
      if (!matchesSubject) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.course.toLowerCase().includes(q) ||
        note.summary.toLowerCase().includes(q) ||
        note.authorName.toLowerCase().includes(q)
      );
    });
  }, [notes, searchQuery, subjectFilter]);

  const handleCommentSubmit = async (noteId: string) => {
    const draft = (commentDrafts[noteId] || '').trim();
    if (!draft) return;
    setSubmittingComment(noteId);
    try {
      await onAddComment(noteId, draft);
      setCommentDrafts((prev) => ({ ...prev, [noteId]: '' }));
    } finally {
      setSubmittingComment(null);
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Profile & Quick Launch Rail */}
        <aside className="lg:col-span-3 space-y-6">
          <section className="bg-white border border-stone-200 rounded-lg p-5">
            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-3.5">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-stone-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center font-semibold text-stone-700 shrink-0">
                      {currentUser.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="font-sans text-base font-semibold text-stone-900 truncate">
                      {currentUser.name}
                    </h2>
                    <p className="text-xs text-stone-500 truncate">
                      {currentUser.university}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs text-stone-600">
                  <div className="truncate">{currentUser.email}</div>
                  <div className="font-mono-tabular text-stone-500">
                    DOB: {currentUser.dateOfBirth}
                  </div>
                  {currentUser.interests?.length > 0 && (
                    <div className="text-stone-700">
                      Interests: {currentUser.interests.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-stone-100 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="font-mono-tabular text-lg font-semibold text-stone-900">
                      {progress.streakDays}d
                    </div>
                    <div className="text-xs text-stone-500">Streak</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-lg font-semibold text-stone-900">
                      {progress.notesPublished}
                    </div>
                    <div className="text-xs text-stone-500">Notes</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-lg font-semibold text-stone-900">
                      {progress.pdfsConvertedToAudio}
                    </div>
                    <div className="text-xs text-stone-500">Audio PDFs</div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onOpenStudentAuth}
                    className="text-xs font-semibold text-[#1B365D] hover:underline"
                  >
                    Switch Student
                  </button>
                  <button
                    type="button"
                    onClick={onStudentLogout}
                    className="text-xs font-medium text-stone-500 hover:text-stone-900"
                  >
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <div>
                <h2 className="font-sans text-base font-semibold text-stone-900">
                  Student Sign-In
                </h2>
                <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                  Log in with your full name, date of birth, university email, university name, and academic interests.
                </p>
                <button
                  type="button"
                  onClick={onOpenStudentAuth}
                  className="mt-4 w-full px-4 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-md transition-colors"
                >
                  Sign In as Student
                </button>
              </div>
            )}
          </section>

          <section className="bg-white border border-stone-200 rounded-lg p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Student Messages</h3>
              <button
                type="button"
                onClick={() => onOpenMessages()}
                className="text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap"
              >
                Open inbox
              </button>
            </div>
            <ul className="mt-3 divide-y divide-slate-100">
              {conversations.slice(0, 3).map((conv) => (
                <li key={conv.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onOpenMessages(conv.id)}
                    className="text-left w-full group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 group-hover:text-[#1B365D] truncate">
                        {conv.title}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#1B365D] shrink-0">
                          {conv.unreadCount} new
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 truncate">
                      {conv.messages[conv.messages.length - 1]?.content || conv.subtitle}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 pt-3 border-t border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 mb-2">
                Message a classmate
              </div>
              <div className="flex flex-wrap gap-1.5">
                {peers.slice(0, 3).map((peer) => (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => onMessageAuthor(peer.id)}
                    className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                  >
                    {peer.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-white border border-stone-200 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-stone-900">Audio & Music Labs</h3>
            <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
              Convert uploaded lecture PDFs into spoken audio briefings, or sign in as a student to explore the harmonic Music Lab.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => onOpenPdfAudio(pdfs[0]?.id)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#1B365D] bg-stone-100 hover:bg-stone-200 rounded-md transition-colors whitespace-nowrap"
              >
                <Headphones className="w-4 h-4 shrink-0" />
                Open Audio Studio
              </button>
              <button
                type="button"
                onClick={onOpenMusicLab}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-stone-800 bg-[#FAF9F6] border border-stone-200 hover:border-[#1B365D] rounded-md transition-colors whitespace-nowrap"
              >
                <Music className="w-4 h-4 shrink-0 text-[#1B365D]" />
                {isAuthenticated ? 'Open Music Lab' : 'Music Lab (Sign In)'}
              </button>
            </div>
          </section>

          <section className="bg-white border border-stone-200 rounded-lg p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900">Upcoming Deadlines</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('opportunities')}
                className="text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap"
              >
                View all
              </button>
            </div>
            <ul className="mt-3 divide-y divide-stone-100">
              {scholarships.slice(0, 3).map((sch) => (
                <li key={sch.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('opportunities')}
                    className="text-left w-full group"
                  >
                    <div className="text-xs font-medium text-stone-900 group-hover:text-[#1B365D] transition-colors">
                      {sch.title}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-500 tabular-nums">
                      {sch.amount} · Due {sch.deadline}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        {/* Center Social Study Notes Feed */}
        <main className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-stone-200 rounded-lg p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-stone-900 text-balance">
                  Academic Commons & Peer Notes
                </h1>
                <p className="mt-1 text-sm text-stone-600">
                  Reviewed lecture syntheses, formal derivations, and course packets across university cohorts.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenShareNote}
                className="px-4 py-2 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Write Note
              </button>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search courses, concepts, or authors..."
                  aria-label="Search study notes"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF9F6] border border-stone-200 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1B365D] focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1 p-1 bg-stone-100 rounded-md overflow-x-auto">
              {subjects.map((subject) => {
                const active = subjectFilter === subject;
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => setSubjectFilter(subject)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {subject}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-lg p-10 text-center">
              <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No matching study notes
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your search filter or publish a new note for this topic.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSubjectFilter('All');
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-lg transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredNotes.map((note) => {
                const isCommentsOpen = Boolean(expandedComments[note.id]);
                return (
                  <article
                    key={note.id}
                    className="bg-white border border-stone-200 rounded-lg p-6"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {note.authorAvatar ? (
                          <img
                            src={note.authorAvatar}
                            alt={note.authorName}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-100 border border-stone-200 flex items-center justify-center text-xs font-semibold text-slate-700 shrink-0">
                            {note.authorName
                              .split(' ')
                              .map((p) => p[0])
                              .join('')
                              .slice(0, 2)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {note.authorName}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {note.authorMajor} · {note.createdAt}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-slate-500 font-mono-tabular whitespace-nowrap">
                          {note.course} · {note.readTimeMinutes}m read
                        </span>
                        {note.authorId !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() => onMessageAuthor(note.authorId)}
                            className="text-xs font-semibold text-[#1B365D] hover:underline whitespace-nowrap"
                          >
                            Message
                          </button>
                        )}
                      </div>
                    </div>

                    <h2 className="mt-4 text-xl font-bold text-slate-900 leading-snug text-balance">
                      {note.title}
                    </h2>
                    <p className="mt-2 text-sm text-slate-700 leading-relaxed">{note.summary}</p>

                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {note.body}
                    </div>

                    {note.keyTakeaways.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-slate-100">
                        <div className="text-xs font-semibold text-slate-900">Key Takeaways</div>
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                          {note.keyTakeaways.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="font-mono-tabular text-slate-400">
                                {String(idx + 1).padStart(2, '0')}.
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {note.attachedMaterialTitle && (
                      <div className="mt-4 flex items-center justify-between gap-3 px-3.5 py-2.5 bg-slate-50 border border-stone-200 rounded-lg">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileAudio className="w-4 h-4 text-[#1B365D] shrink-0" />
                          <span className="text-xs font-medium text-slate-800 truncate">
                            {note.attachedMaterialTitle}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenPdfAudio(note.attachedMaterialId)}
                          className="text-xs font-semibold text-[#1B365D] hover:underline whitespace-nowrap shrink-0"
                        >
                          Listen / Read PDF
                        </button>
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => onLikeNote(note.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                            note.likedByUser
                              ? 'text-[#1B365D] bg-stone-100'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${note.likedByUser ? 'fill-[#1B365D]' : ''}`}
                          />
                          <span className="tabular-nums">{note.likes}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedComments((prev) => ({
                              ...prev,
                              [note.id]: !prev[note.id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span className="tabular-nums">{note.comments.length} Comments</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onBookmarkNote(note.id)}
                        aria-label="Bookmark study note"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          note.bookmarkedByUser
                            ? 'text-slate-900 bg-slate-100'
                            : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${note.bookmarkedByUser ? 'fill-slate-900' : ''}`}
                        />
                        <span>{note.bookmarkedByUser ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>

                    {isCommentsOpen && (
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                        {note.comments.length > 0 ? (
                          <div className="space-y-3">
                            {note.comments.map((comment) => (
                              <div key={comment.id} className="text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-900">
                                    {comment.authorName}
                                  </span>
                                  <span className="text-slate-400">·</span>
                                  <span className="text-slate-500">{comment.authorMajor}</span>
                                  <span className="text-slate-400">·</span>
                                  <span className="text-slate-400">{comment.createdAt}</span>
                                </div>
                                <p className="mt-1 text-slate-700 leading-relaxed">
                                  {comment.content}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500">
                            No peer comments yet. Ask a follow-up question or share a mnemonic.
                          </p>
                        )}

                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={commentDrafts[note.id] || ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({ ...prev, [note.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleCommentSubmit(note.id);
                              }
                            }}
                            placeholder="Add a peer comment or question..."
                            className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D] focus:bg-white"
                          />
                          <button
                            type="button"
                            disabled={submittingComment === note.id}
                            onClick={() => handleCommentSubmit(note.id)}
                            className="px-3 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Post
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </main>

        {/* Right Collaboration & Rigorous Coursework Rail */}
        <aside className="lg:col-span-3 space-y-6">
          <section className="bg-white border border-stone-200 rounded-lg p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900">Honours Seminars</h3>
              <button
                type="button"
                onClick={onOpenSeminars}
                className="text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap"
              >
                Open curriculum
              </button>
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Formal theorems, primary citations, and worked proof problem sets.
            </p>
            <ul className="mt-3 divide-y divide-stone-100">
              {seminars.slice(0, 3).map((sem) => (
                <li key={sem.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={onOpenSeminars}
                    className="text-left w-full group"
                  >
                    <div className="text-[11px] font-mono-tabular text-stone-500">
                      {sem.course} · {sem.rigorLevel}
                    </div>
                    <div className="text-xs font-semibold text-stone-900 group-hover:text-[#1B365D] transition-colors">
                      {sem.title}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-stone-200 rounded-lg p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900">Active Study Projects</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('projects')}
                className="text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap"
              >
                All teams
              </button>
            </div>
            <div className="mt-3 divide-y divide-stone-100">
              {projects.slice(0, 3).map((proj) => {
                const doneCount = proj.tasks.filter((t) => t.status === 'done').length;
                return (
                  <div key={proj.id} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onNavigateTab('projects')}
                      className="text-left w-full group"
                    >
                      <div className="text-xs font-semibold text-stone-900 group-hover:text-[#1B365D] transition-colors">
                        {proj.title}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-stone-500 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>{proj.members.length} members</span>
                        <span>·</span>
                        <span>
                          {doneCount}/{proj.tasks.length} tasks done
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
            <img
              src="/src/assets/images/hero_campus_study_1796382140278.jpg"
              alt="Students collaborating in a university library"
              referrerPolicy="no-referrer"
              className="w-full h-36 object-cover"
            />
            <div className="p-5">
              <div className="text-xs text-stone-500">Weekly Progress · Goal {progress.weeklyGoalHours}h</div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-mono-tabular text-2xl font-semibold text-stone-900">
                  {progress.weeklyHours}h
                </span>
                <span className="text-xs font-medium text-emerald-800">
                  On track
                </span>
              </div>
              <div className="mt-3 h-2 w-full bg-stone-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1B365D] rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((progress.weeklyHours / progress.weeklyGoalHours) * 100))}%`,
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('progress')}
                className="mt-4 w-full px-4 py-2 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors"
              >
                Open Learning Dashboard
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
