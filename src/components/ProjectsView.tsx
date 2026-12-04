import React, { useState } from 'react';
import { CheckCircle2, Circle, Clock, Plus, Send, Users } from 'lucide-react';
import type { StudyProject, TaskStatus } from '../types';

interface ProjectsViewProps {
  projects: StudyProject[];
  onCreateProject: (payload: {
    title: string;
    course: string;
    discipline: string;
    description: string;
    targetDate: string;
  }) => Promise<void>;
  onToggleJoin: (projectId: string) => Promise<void>;
  onAddTask: (projectId: string, title: string, dueDate: string) => Promise<void>;
  onUpdateTaskStatus: (projectId: string, taskId: string, status: TaskStatus) => Promise<void>;
  onPostUpdate: (projectId: string, message: string) => Promise<void>;
}

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: 'todo',
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  onCreateProject,
  onToggleJoin,
  onAddTask,
  onUpdateTaskStatus,
  onPostUpdate,
}) => {
  const [selectedId, setSelectedId] = useState<string>(projects[0]?.id || '');
  const [showNewForm, setShowNewForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCourse, setNewCourse] = useState('');
  const [newDiscipline, setNewDiscipline] = useState('Computer Science');
  const [newDescription, setNewDescription] = useState('');
  const [newTargetDate, setNewTargetDate] = useState('Jan 30, 2027');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('Dec 20');
  const [updateMsg, setUpdateMsg] = useState('');

  const activeProject = projects.find((p) => p.id === selectedId) || projects[0];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDescription.trim()) return;
    await onCreateProject({
      title: newTitle,
      course: newCourse || 'TEAM 101',
      discipline: newDiscipline,
      description: newDescription,
      targetDate: newTargetDate,
    });
    setNewTitle('');
    setNewCourse('');
    setNewDescription('');
    setShowNewForm(false);
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !taskTitle.trim()) return;
    await onAddTask(activeProject.id, taskTitle, taskDue);
    setTaskTitle('');
  };

  const handlePostUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !updateMsg.trim()) return;
    await onPostUpdate(activeProject.id, updateMsg);
    setUpdateMsg('');
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Collaborative Student Projects
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            Join interdisciplinary study teams, coordinate shared task boards, and post research progress updates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showNewForm ? 'Close Form' : 'New Project'}
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreate}
          className="mt-6 bg-white border border-stone-200 rounded-lg p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-stone-900">Launch a Student Project</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Title
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Campus Solar Microgrid Optimizer"
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Course / Code
              </label>
              <input
                type="text"
                value={newCourse}
                onChange={(e) => setNewCourse(e.target.value)}
                placeholder="e.g., ENG 312"
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Discipline
              </label>
              <input
                type="text"
                value={newDiscipline}
                onChange={(e) => setNewDiscipline(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Milestone Date
              </label>
              <input
                type="text"
                value={newTargetDate}
                onChange={(e) => setNewTargetDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Project Scope & Collaborators Needed
            </label>
            <textarea
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Describe the research objective, deliverables, and roles open to peers..."
              className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-lg"
            >
              Create Project Room
            </button>
          </div>
        </form>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Project Directory */}
        <div className="lg:col-span-4 space-y-3">
          {projects.map((proj) => {
            const isSelected = activeProject?.id === proj.id;
            const doneCount = proj.tasks.filter((t) => t.status === 'done').length;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => setSelectedId(proj.id)}
                className={`w-full text-left p-5 rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-white border-[#1B365D] ring-1 ring-[#1B365D]'
                    : 'bg-white border-stone-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono-tabular">{proj.course}</span>
                  <span>{proj.discipline}</span>
                </div>
                <h2 className="mt-1.5 text-base font-bold text-stone-900">{proj.title}</h2>
                <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {proj.description}
                </p>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <span>{proj.members.length} members</span>
                  <span>
                    {doneCount}/{proj.tasks.length} tasks done
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Project Workspace */}
        {activeProject && (
          <div className="lg:col-span-8 bg-white border border-stone-200 rounded-lg p-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500 font-mono-tabular">
                  {activeProject.course} · {activeProject.discipline} · Target {activeProject.targetDate}
                </div>
                <h2 className="mt-1.5 text-2xl font-bold text-stone-900">
                  {activeProject.title}
                </h2>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                  {activeProject.description}
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                  <Users className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Team: {activeProject.members.join(', ')}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleJoin(activeProject.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeProject.joinedByUser
                    ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                    : 'bg-[#1B365D] text-white hover:bg-[#132744]'
                }`}
              >
                {activeProject.joinedByUser ? 'Leave Team' : 'Join Project'}
              </button>
            </div>

            {/* Shared Task Board */}
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-stone-900">Shared Milestones</h3>
                <span className="text-xs text-slate-500">Click status to advance</span>
              </div>

              <div className="mt-3 divide-y divide-slate-100 border border-stone-200 rounded-lg">
                {activeProject.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTaskStatus(activeProject.id, task.id, NEXT_STATUS[task.status])
                        }
                        aria-label={`Change status for ${task.title}`}
                        className="shrink-0 text-slate-500 hover:text-[#1B365D]"
                      >
                        {task.status === 'done' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : task.status === 'in_progress' ? (
                          <Clock className="w-4 h-4 text-amber-600" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium ${
                            task.status === 'done'
                              ? 'line-through text-slate-400'
                              : 'text-stone-900'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {task.assignee} · Due {task.dueDate}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTaskStatus(activeProject.id, task.id, NEXT_STATUS[task.status])
                      }
                      className={`text-xs font-medium px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 ${
                        task.status === 'done'
                          ? 'text-emerald-700 bg-emerald-50'
                          : task.status === 'in_progress'
                            ? 'text-amber-700 bg-amber-50'
                            : 'text-slate-600 bg-slate-100'
                      }`}
                    >
                      {STATUS_LABEL[task.status]}
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddTask} className="mt-3 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Add a shared milestone or deliverable..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D] focus:bg-white"
                />
                <input
                  type="text"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  placeholder="Due date"
                  className="w-full sm:w-28 px-3 py-2 text-xs bg-slate-50 border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D] focus:bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap"
                >
                  Add Task
                </button>
              </form>
            </div>

            {/* Project Updates & Discussion */}
            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">Team Activity Log</h3>
              <form onSubmit={handlePostUpdate} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={updateMsg}
                  onChange={(e) => setUpdateMsg(e.target.value)}
                  placeholder="Share progress, meeting notes, or a question with collaborators..."
                  className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-stone-200 rounded-lg focus:outline-none focus:border-[#1B365D] focus:bg-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-lg whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Post Update
                </button>
              </form>

              <ul className="mt-4 divide-y divide-slate-100">
                {activeProject.updates.map((u) => (
                  <li key={u.id} className="py-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{u.authorName}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-400">{u.createdAt}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700 leading-relaxed">{u.message}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
