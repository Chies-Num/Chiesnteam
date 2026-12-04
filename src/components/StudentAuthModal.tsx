import React, { useState } from 'react';
import { GraduationCap, X } from 'lucide-react';
import type { StudentProfile } from '../types';

interface StudentAuthFormProps {
  initialStudent?: StudentProfile;
  registeredStudents?: StudentProfile[];
  onLogin: (payload: {
    fullName: string;
    dateOfBirth: string;
    email: string;
    university: string;
    interest: string;
  }) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

const SUGGESTED_INTERESTS = [
  'Pure Mathematics',
  'Computational Biology',
  'Systems & CS',
  'Economic Theory',
  'Neuroscience',
  'Public Policy',
];

export const StudentAuthForm: React.FC<StudentAuthFormProps> = ({
  initialStudent,
  registeredStudents = [],
  onLogin,
  onCancel,
  submitLabel = 'Sign In to Scholaria',
}) => {
  const [fullName, setFullName] = useState(initialStudent?.name || '');
  const [dateOfBirth, setDateOfBirth] = useState(initialStudent?.dateOfBirth || '');
  const [email, setEmail] = useState(initialStudent?.email || '');
  const [university, setUniversity] = useState(initialStudent?.university || '');
  const [interest, setInterest] = useState(
    initialStudent?.interests?.join(', ') || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSelectSuggested = (item: string) => {
    const current = interest
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (current.includes(item)) {
      setInterest(current.filter((x) => x !== item).join(', '));
    } else {
      setInterest([...current, item].join(', '));
    }
  };

  const handleQuickFill = (stu: StudentProfile) => {
    setFullName(stu.name);
    setDateOfBirth(stu.dateOfBirth);
    setEmail(stu.email);
    setUniversity(stu.university);
    setInterest(stu.interests.join(', '));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !fullName.trim() ||
      !dateOfBirth.trim() ||
      !email.trim() ||
      !university.trim() ||
      !interest.trim()
    ) {
      setError(
        'Please complete your full name, date of birth, email, university name, and academic interest.'
      );
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onLogin({
        fullName,
        dateOfBirth,
        email,
        university,
        interest,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {registeredStudents.length > 0 && (
        <div className="pb-3 border-b border-stone-200">
          <div className="text-xs font-semibold text-stone-600 mb-2">
            Returning Scholars
          </div>
          <div className="flex flex-wrap gap-2">
            {registeredStudents.map((stu) => (
              <button
                key={stu.id}
                type="button"
                onClick={() => handleQuickFill(stu)}
                className="px-3 py-1.5 text-xs font-medium text-stone-800 bg-[#FAF9F6] border border-stone-200 hover:border-[#1B365D] rounded-md transition-colors"
              >
                {stu.name} · {stu.university}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="px-3.5 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-800 mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., Maya Lin"
            className="w-full px-3.5 py-2 text-sm bg-white border border-stone-200 rounded-md text-stone-900 focus:outline-none focus:border-[#1B365D]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-800 mb-1.5">
            Date of Birth
          </label>
          <input
            type="date"
            required
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-white border border-stone-200 rounded-md text-stone-900 font-mono-tabular focus:outline-none focus:border-[#1B365D]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-800 mb-1.5">
            University Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g., student@university.edu"
            className="w-full px-3.5 py-2 text-sm bg-white border border-stone-200 rounded-md text-stone-900 focus:outline-none focus:border-[#1B365D]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-800 mb-1.5">
            University Name
          </label>
          <input
            type="text"
            required
            value={university}
            onChange={(e) => setUniversity(e.target.value)}
            placeholder="e.g., University of Edinburgh"
            className="w-full px-3.5 py-2 text-sm bg-white border border-stone-200 rounded-md text-stone-900 focus:outline-none focus:border-[#1B365D]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-stone-800 mb-1.5">
          Academic Interest(s)
        </label>
        <input
          type="text"
          required
          value={interest}
          onChange={(e) => setInterest(e.target.value)}
          placeholder="e.g., Pure Mathematics, Computational Biology"
          className="w-full px-3.5 py-2 text-sm bg-white border border-stone-200 rounded-md text-stone-900 focus:outline-none focus:border-[#1B365D]"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SUGGESTED_INTERESTS.map((item) => {
            const active = interest
              .split(',')
              .map((s) => s.trim())
              .includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => handleSelectSuggested(item)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                  active
                    ? 'bg-[#1B365D] border-[#1B365D] text-white'
                    : 'bg-[#FAF9F6] border-stone-200 text-stone-700 hover:border-stone-400'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-stone-700 hover:bg-stone-100 rounded-md transition-colors"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1B365D] hover:bg-[#132744] disabled:opacity-60 rounded-md transition-colors"
        >
          <GraduationCap className="w-4 h-4" />
          {submitting ? 'Signing In...' : submitLabel}
        </button>
      </div>
    </form>
  );
};

interface StudentAuthModalProps {
  isOpen: boolean;
  currentUser: StudentProfile;
  registeredStudents: StudentProfile[];
  onClose: () => void;
  onLogin: (payload: {
    fullName: string;
    dateOfBirth: string;
    email: string;
    university: string;
    interest: string;
  }) => Promise<void>;
}

export const StudentAuthModal: React.FC<StudentAuthModalProps> = ({
  isOpen,
  currentUser,
  registeredStudents,
  onClose,
  onLogin,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900 flex items-center justify-center p-4 bg-cover bg-center"
      style={{
        backgroundImage: `linear-gradient(rgba(24, 24, 27, 0.42), rgba(24, 24, 27, 0.56)), url('/src/assets/images/library_shelves_wallpaper_1796383425947.jpg')`,
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-signin-heading"
    >
      <div className="bg-[#FAF9F6]/95 backdrop-blur-sm border border-stone-200 rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-stone-200">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#1B365D] font-semibold">
              Scholaria · School Login Portal
            </div>
            <h2 id="student-signin-heading" className="mt-0.5 text-xl font-bold text-stone-900">
              Student Sign-In & Academic Profile
            </h2>
            <p className="mt-0.5 text-xs text-stone-600">
              Enter your academic credentials to personalize notes, seminars, Music Lab, and peer messages.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-200/70 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5">
          <StudentAuthForm
            initialStudent={currentUser}
            registeredStudents={registeredStudents}
            onLogin={async (payload) => {
              await onLogin(payload);
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
};
