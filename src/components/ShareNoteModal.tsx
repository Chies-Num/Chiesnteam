import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { PdfMaterial } from '../types';

interface ShareNoteModalProps {
  isOpen: boolean;
  pdfs: PdfMaterial[];
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    course: string;
    subject: string;
    summary: string;
    body: string;
    keyTakeaways: string[];
    attachedMaterialTitle?: string;
  }) => Promise<void>;
}

export const ShareNoteModal: React.FC<ShareNoteModalProps> = ({
  isOpen,
  pdfs,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('BIO 302');
  const [subject, setSubject] = useState('Biology');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [takeawaysText, setTakeawaysText] = useState('');
  const [attachedMaterialTitle, setAttachedMaterialTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError('Please enter both a title and study note content.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const keyTakeaways = takeawaysText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await onSubmit({
        title,
        course,
        subject,
        summary,
        body,
        keyTakeaways,
        attachedMaterialTitle: attachedMaterialTitle || undefined,
      });
      setTitle('');
      setSummary('');
      setBody('');
      setTakeawaysText('');
      setAttachedMaterialTitle('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish note.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-note-heading"
    >
      <div className="bg-white border border-stone-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 id="share-note-heading" className="text-xl font-bold text-stone-900">
            Publish Study Note
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 text-slate-500 hover:text-stone-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Note Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Eigenvalue Decomposition & PCA Intuition"
              className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Course Code
              </label>
              <input
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="e.g., MATH 240"
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Subject Area
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
              >
                <option value="Biology">Biology</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Economics">Economics</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Neuroscience">Neuroscience</option>
                <option value="Engineering">Engineering</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              One-Line Summary
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What core concept does this note clarify?"
              className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Detailed Study Notes
            </label>
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write definitions, intuition, proofs, or exam review points..."
              className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Key Takeaways (one per line)
            </label>
            <textarea
              rows={2}
              value={takeawaysText}
              onChange={(e) => setTakeawaysText(e.target.value)}
              placeholder="Takeaway 1&#10;Takeaway 2"
              className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Attach School PDF (optional)
            </label>
            <select
              value={attachedMaterialTitle}
              onChange={(e) => setAttachedMaterialTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="">None</option>
              {pdfs.map((pdf) => (
                <option key={pdf.id} value={`${pdf.title}.pdf`}>
                  {pdf.course} — {pdf.title}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-50 rounded-lg transition-colors"
            >
              {submitting ? 'Publishing...' : 'Publish Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
