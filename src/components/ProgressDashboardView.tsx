import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import type { LearningProgress, PdfMaterial, StudentProfile } from '../types';
import { StudentAuthForm } from './StudentAuthModal';

interface ProgressDashboardViewProps {
  isAuthenticated: boolean;
  currentUser: StudentProfile;
  registeredStudents: StudentProfile[];
  pdfs: PdfMaterial[];
  progress: LearningProgress;
  onToggleGoal: (goalId: string) => Promise<void>;
  onAddGoal: (title: string, category?: string, targetDay?: string) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
  onUpdateWeeklyGoalHours: (weeklyGoalHours: number) => Promise<void>;
  onLogStudyHours: (hours: number, day: string) => Promise<void>;
  onResumePdf: (pdfId: string, page: number) => void;
  onStudentLogin: (payload: {
    fullName: string;
    dateOfBirth: string;
    email: string;
    university: string;
    interest: string;
  }) => Promise<void>;
  onStudentLogout: () => Promise<void>;
}

const GOAL_CATEGORIES = ['Study', 'Reading & Audio', 'Video Lecture', 'Project', 'Music Lab', 'Scholarship'];
const GOAL_DAYS = ['This Week', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const ProgressDashboardView: React.FC<ProgressDashboardViewProps> = ({
  isAuthenticated,
  currentUser,
  registeredStudents,
  pdfs,
  progress,
  onToggleGoal,
  onAddGoal,
  onDeleteGoal,
  onUpdateWeeklyGoalHours,
  onLogStudyHours,
  onResumePdf,
  onStudentLogin,
  onStudentLogout,
}) => {
  const [goalInput, setGoalInput] = useState('');
  const [goalCategory, setGoalCategory] = useState('Study');
  const [goalDay, setGoalDay] = useState('This Week');
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetHoursDraft, setTargetHoursDraft] = useState(String(progress.weeklyGoalHours));
  const [logDay, setLogDay] = useState('Fri');
  const [editingLogin, setEditingLogin] = useState(false);

  const maxHours = Math.max(3.5, ...progress.weeklyActivity.map((d) => d.hours));
  const totalLibraryPages = pdfs.reduce((sum, p) => sum + p.pagesCount, 0);
  const overallReadingPct =
    totalLibraryPages > 0
      ? Math.min(100, Math.round((progress.totalPagesRead / totalLibraryPages) * 100))
      : 0;

  const completedGoalsCount = progress.goals.filter((g) => g.completed).length;
  const goalsPct =
    progress.goals.length > 0
      ? Math.round((completedGoalsCount / progress.goals.length) * 100)
      : 0;
  const weeklyHoursPct =
    progress.weeklyGoalHours > 0
      ? Math.min(100, Math.round((progress.weeklyHours / progress.weeklyGoalHours) * 100))
      : 0;

  const handleGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput.trim()) return;
    await onAddGoal(goalInput, goalCategory, goalDay);
    setGoalInput('');
  };

  const handleSaveTargetHours = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(targetHoursDraft);
    if (!Number.isFinite(num) || num < 1 || num > 80) return;
    await onUpdateWeeklyGoalHours(num);
    setEditingTarget(false);
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      <div className="pb-6 border-b border-stone-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Personal Learning Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {currentUser.name} · {currentUser.university} · {currentUser.major}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
          {editingTarget ? (
            <form onSubmit={handleSaveTargetHours} className="flex items-center gap-2">
              <label className="text-stone-600 font-medium">Weekly Hours Goal:</label>
              <input
                type="number"
                min={1}
                max={80}
                step={0.5}
                value={targetHoursDraft}
                onChange={(e) => setTargetHoursDraft(e.target.value)}
                className="w-20 px-2.5 py-1 text-xs font-mono-tabular bg-white border border-stone-300 rounded-md focus:outline-none focus:border-[#1B365D]"
              />
              <button
                type="submit"
                className="px-3 py-1 text-xs font-semibold text-white bg-[#1B365D] rounded-md"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingTarget(false)}
                className="px-2 py-1 text-xs text-stone-600 hover:text-stone-900"
              >
                Cancel
              </button>
            </form>
          ) : (
            <>
              <span>
                Weekly Target:{' '}
                <span className="font-mono-tabular font-semibold text-stone-900">
                  {progress.weeklyHours} / {progress.weeklyGoalHours} hours ({weeklyHoursPct}%)
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setTargetHoursDraft(String(progress.weeklyGoalHours));
                  setEditingTarget(true);
                }}
                className="text-xs font-semibold text-[#1B365D] hover:underline"
              >
                Set Target
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4-Column Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Study Streak</div>
          <div className="mt-2 font-mono-tabular text-3xl font-semibold text-stone-900">
            {progress.streakDays} days
          </div>
          <div className="mt-1 text-xs text-emerald-700 font-medium">Consistent daily activity</div>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Weekly Study Time</div>
          <div className="mt-2 font-mono-tabular text-3xl font-semibold text-stone-900">
            {progress.weeklyHours} hrs
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {Math.min(100, Math.round((progress.weeklyHours / progress.weeklyGoalHours) * 100))}% of weekly goal
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Notes Published</div>
          <div className="mt-2 font-mono-tabular text-3xl font-semibold text-stone-900">
            {progress.notesPublished}
          </div>
          <div className="mt-1 text-xs text-slate-600">Shared with peer cohorts</div>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Reading Progress</div>
          <div className="mt-2 font-mono-tabular text-3xl font-semibold text-stone-900">
            {progress.totalPagesRead} / {totalLibraryPages}p
          </div>
          <div className="mt-1 text-xs text-slate-600 tabular-nums">
            {overallReadingPct}% read · {progress.pdfsConvertedToAudio} audio · {progress.lecturesCompleted} lectures
          </div>
        </div>
      </div>

      {/* Chart & Goals Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 bg-white border border-stone-200 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-stone-900">Weekly Study Hours</h2>
              <p className="text-xs text-slate-500">
                Daily logged reading, video lecture review, and audio listening hours
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-slate-600">
              Total: {progress.weeklyHours}h
            </span>
          </div>

          <div className="mt-8 grid grid-cols-7 gap-3 items-end h-52 pt-4 border-b border-stone-200 pb-3">
            {progress.weeklyActivity.map((day) => {
              const heightPct = Math.max(8, Math.round((day.hours / maxHours) * 100));
              return (
                <div key={day.day} className="flex flex-col items-center justify-end h-full gap-2">
                  <span className="font-mono-tabular text-xs text-slate-600">
                    {day.hours.toFixed(1)}h
                  </span>
                  <div className="w-full max-w-[44px] bg-slate-100 rounded-t-md h-36 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-[#1B365D] rounded-t-md transition-all"
                      style={{ height: `${heightPct}%` }}
                      title={`${day.day}: ${day.hours} hours, ${day.notesReviewed} notes reviewed`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-3 text-center">
            {progress.weeklyActivity.map((day) => (
              <div key={day.day}>
                <div className="text-xs font-semibold text-slate-700">{day.day}</div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {day.notesReviewed} notes
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-stone-600">
              Log study session toward this week:
            </div>
            <div className="flex items-center gap-2">
              <select
                value={logDay}
                onChange={(e) => setLogDay(e.target.value)}
                aria-label="Select day for study session"
                className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-stone-200 rounded-md focus:outline-none focus:border-[#1B365D]"
              >
                {progress.weeklyActivity.map((d) => (
                  <option key={d.day} value={d.day}>
                    {d.day}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onLogStudyHours(0.5, logDay)}
                className="px-2.5 py-1.5 text-xs font-semibold text-[#1B365D] bg-stone-100 hover:bg-stone-200 rounded-md font-mono-tabular"
              >
                +0.5h
              </button>
              <button
                type="button"
                onClick={() => onLogStudyHours(1.0, logDay)}
                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-md font-mono-tabular"
              >
                +1.0h
              </button>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-stone-200 rounded-lg p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-stone-900">Weekly Study Goals</h2>
              <p className="text-xs text-slate-500">
                Set milestones for this week and track completion
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-stone-800 shrink-0">
              {completedGoalsCount} / {progress.goals.length} ({goalsPct}%)
            </span>
          </div>

          <div className="mt-3 h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                goalsPct >= 100 ? 'bg-emerald-600' : 'bg-[#1B365D]'
              }`}
              style={{ width: `${goalsPct}%` }}
            />
          </div>

          <form onSubmit={handleGoalSubmit} className="mt-4 space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="Set a goal for this week..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D] focus:bg-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-lg whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Set Goal
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={goalCategory}
                onChange={(e) => setGoalCategory(e.target.value)}
                aria-label="Weekly goal category"
                className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#1B365D]"
              >
                {GOAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={goalDay}
                onChange={(e) => setGoalDay(e.target.value)}
                aria-label="Weekly goal target day"
                className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#1B365D]"
              >
                {GOAL_DAYS.map((day) => (
                  <option key={day} value={day}>
                    Target: {day}
                  </option>
                ))}
              </select>
            </div>
          </form>

          <ul className="mt-4 divide-y divide-slate-100">
            {progress.goals.map((goal) => (
              <li key={goal.id} className="py-3 flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onToggleGoal(goal.id)}
                  className="flex-1 text-left flex items-start gap-3 group min-w-0"
                >
                  {goal.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 group-hover:text-[#1B365D] mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-sm leading-snug ${
                        goal.completed ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {goal.title}
                    </div>
                    {(goal.category || goal.targetDay) && (
                      <div className="mt-0.5 text-[11px] font-mono-tabular text-stone-500">
                        {[goal.category, goal.targetDay].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteGoal(goal.id)}
                  aria-label="Remove weekly goal"
                  className="p-1 text-stone-400 hover:text-red-700 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Reading Progress Tracker */}
      <section className="bg-white border border-stone-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
          <div>
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1B365D]" />
              Reading Progress Tracker
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Per-document page tracking across assigned course PDFs and uploaded packets.
            </p>
          </div>
          <div className="font-mono-tabular text-xs font-semibold text-stone-800">
            {progress.totalPagesRead} / {totalLibraryPages} pages · {overallReadingPct}% overall
          </div>
        </div>

        <div className="mt-4 divide-y divide-stone-100">
          {pdfs.map((pdf) => {
            const pagesReadCount = pdf.pagesRead?.length || 0;
            const pct = pdf.readingPercent || 0;
            const resumePage = pdf.lastReadPage || 1;
            return (
              <div
                key={pdf.id}
                className="py-4 first:pt-2 last:pb-2 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-stone-500 font-mono-tabular">
                    <span>{pdf.course}</span>
                    <span>·</span>
                    <span>{pdf.author}</span>
                    <span>·</span>
                    <span>Last read: Page {resumePage}</span>
                  </div>
                  <div className="text-sm font-bold text-stone-900 truncate">{pdf.title}</div>
                </div>

                <div className="flex items-center gap-5 shrink-0">
                  <div className="w-44 space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="text-stone-600">
                        {pagesReadCount} / {pdf.pagesCount} pages
                      </span>
                      <span className="font-semibold text-stone-900">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          pct >= 100 ? 'bg-emerald-600' : 'bg-[#1B365D]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onResumePdf(pdf.id, resumePage)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-md whitespace-nowrap transition-colors"
                  >
                    {pct >= 100 ? 'Review PDF' : `Resume Page ${resumePage}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements */}
      <section className="bg-white border border-stone-200 rounded-lg p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Achievements & Milestones</h2>
            <p className="text-xs text-slate-500">
              Earned through consistent study habits, peer note sharing, and media completion
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-slate-700">
            {progress.achievements.filter((a) => a.unlocked).length} /{' '}
            {progress.achievements.length} Unlocked
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {progress.achievements.map((ach) => {
            const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));
            return (
              <div
                key={ach.id}
                className={`p-4 rounded-lg border ${
                  ach.unlocked
                    ? 'bg-slate-50/70 border-stone-200'
                    : 'bg-white border-stone-200 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">{ach.category}</span>
                  <span
                    className={`font-medium ${
                      ach.unlocked ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {ach.unlocked ? `Unlocked · ${ach.unlockedAt || 'Earned'}` : 'In Progress'}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <Award
                    className={`w-4 h-4 shrink-0 ${
                      ach.unlocked ? 'text-[#1B365D]' : 'text-slate-400'
                    }`}
                  />
                  <h3 className="text-sm font-bold text-stone-900">{ach.title}</h3>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{ach.description}</p>
                <div className="mt-3 flex items-center justify-between text-xs font-mono-tabular text-slate-600">
                  <span>
                    {Math.min(ach.progress, ach.target)} / {ach.target}
                  </span>
                  <span>{pct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      ach.unlocked ? 'bg-emerald-600' : 'bg-[#1B365D]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Student Sign-In & Academic Credentials Section */}
      <section className="bg-white border border-stone-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              Student Sign-In & Academic Record
            </h2>
            <p className="text-xs text-stone-500">
              Log in or update your full name, date of birth, university email, university name, and study interests.
            </p>
          </div>
          {isAuthenticated && !editingLogin && (
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingLogin(true)}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-md transition-colors"
              >
                Switch / Update Student
              </button>
              <button
                type="button"
                onClick={onStudentLogout}
                className="px-3.5 py-2 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>

        {!isAuthenticated || editingLogin ? (
          <div
            className="mt-5 rounded-lg overflow-hidden border border-stone-200 p-5 sm:p-8 bg-cover bg-center"
            style={{
              backgroundImage: `linear-gradient(rgba(24, 24, 27, 0.36), rgba(24, 24, 27, 0.48)), url('/src/assets/images/library_shelves_wallpaper_1796383425947.jpg')`,
            }}
          >
            <div className="max-w-2xl mx-auto bg-[#FAF9F6]/95 backdrop-blur-sm border border-stone-200 rounded-lg p-5 sm:p-6 shadow-md">
              <StudentAuthForm
                initialStudent={isAuthenticated ? currentUser : undefined}
                registeredStudents={registeredStudents}
                onLogin={async (payload) => {
                  await onStudentLogin(payload);
                  setEditingLogin(false);
                }}
                onCancel={editingLogin ? () => setEditingLogin(false) : undefined}
                submitLabel={editingLogin ? 'Save & Switch Account' : 'Sign In as Student'}
              />
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
            <div className="p-3.5 bg-[#FAF9F6] border border-stone-200 rounded-md">
              <div className="text-stone-500">Full Name</div>
              <div className="mt-1 text-sm font-semibold text-stone-900">{currentUser.name}</div>
            </div>
            <div className="p-3.5 bg-[#FAF9F6] border border-stone-200 rounded-md">
              <div className="text-stone-500">Date of Birth</div>
              <div className="mt-1 text-sm font-mono-tabular font-semibold text-stone-900">
                {currentUser.dateOfBirth}
              </div>
            </div>
            <div className="p-3.5 bg-[#FAF9F6] border border-stone-200 rounded-md">
              <div className="text-stone-500">University Email</div>
              <div className="mt-1 text-sm font-semibold text-stone-900 truncate">
                {currentUser.email}
              </div>
            </div>
            <div className="p-3.5 bg-[#FAF9F6] border border-stone-200 rounded-md">
              <div className="text-stone-500">University Name</div>
              <div className="mt-1 text-sm font-semibold text-stone-900">
                {currentUser.university}
              </div>
            </div>
            <div className="p-3.5 bg-[#FAF9F6] border border-stone-200 rounded-md">
              <div className="text-stone-500">Academic Interests</div>
              <div className="mt-1 text-sm font-semibold text-stone-900">
                {currentUser.interests?.join(', ') || currentUser.major}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
