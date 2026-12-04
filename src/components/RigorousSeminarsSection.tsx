import React, { useMemo, useState } from 'react';
import { BookMarked, CheckCircle2, Headphones } from 'lucide-react';
import type { RigorousSeminar } from '../types';

interface RigorousSeminarsSectionProps {
  seminars: RigorousSeminar[];
  onToggleMastered: (seminarId: string) => Promise<void>;
  onMarkProblemSolved: (seminarId: string, problemId: string) => Promise<void>;
  onSendSeminarToAudio: (seminar: RigorousSeminar) => void;
}

export const RigorousSeminarsSection: React.FC<RigorousSeminarsSectionProps> = ({
  seminars,
  onToggleMastered,
  onMarkProblemSolved,
  onSendSeminarToAudio,
}) => {
  const [disciplineFilter, setDisciplineFilter] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string>(seminars[0]?.id || '');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealedDerivations, setRevealedDerivations] = useState<Record<string, boolean>>({});

  const disciplines = useMemo(
    () => ['All', ...Array.from(new Set(seminars.map((s) => s.discipline)))],
    [seminars]
  );

  const filteredSeminars = useMemo(
    () =>
      disciplineFilter === 'All'
        ? seminars
        : seminars.filter((s) => s.discipline === disciplineFilter),
    [seminars, disciplineFilter]
  );

  const activeSeminar =
    filteredSeminars.find((s) => s.id === selectedId) || filteredSeminars[0] || seminars[0];

  const handleSelectOption = async (seminarId: string, problemId: string, optionIdx: number, correctIdx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [problemId]: optionIdx }));
    setRevealedDerivations((prev) => ({ ...prev, [problemId]: true }));
    if (optionIdx === correctIdx) {
      await onMarkProblemSolved(seminarId, problemId);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
          {disciplines.map((disc) => {
            const active = disciplineFilter === disc;
            return (
              <button
                key={disc}
                type="button"
                onClick={() => setDisciplineFilter(disc)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {disc}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-stone-600 font-mono-tabular">
          {seminars.filter((s) => s.mastered).length} / {seminars.length} Honours Seminars Mastered
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Syllabus Index */}
        <aside className="lg:col-span-4 space-y-2.5">
          {filteredSeminars.map((sem) => {
            const isSelected = activeSeminar?.id === sem.id;
            const solvedCount = sem.problems.filter((p) => p.solvedByUser).length;
            return (
              <button
                key={sem.id}
                type="button"
                onClick={() => setSelectedId(sem.id)}
                className={`w-full text-left p-4 rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-white border-[#1B365D] ring-1 ring-[#1B365D]'
                    : 'bg-white border-stone-200 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span className="font-mono-tabular font-semibold text-stone-700">
                    {sem.course} · {sem.rigorLevel}
                  </span>
                  {sem.mastered && (
                    <span className="text-emerald-800 font-medium">Mastered</span>
                  )}
                </div>
                <h2 className="mt-1.5 text-base font-bold text-stone-900 leading-snug">
                  {sem.title}
                </h2>
                <div className="mt-2 flex items-center justify-between text-xs text-stone-500 tabular-nums">
                  <span>{sem.discipline}</span>
                  <span>
                    {solvedCount}/{sem.problems.length} proofs checked
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Monograph & Problem Set */}
        {activeSeminar && (
          <section className="lg:col-span-8 bg-white border border-stone-200 rounded-lg p-6 sm:p-8 space-y-8">
            <div className="pb-6 border-b border-stone-200">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
                <span className="font-mono-tabular">
                  {activeSeminar.course} · {activeSeminar.discipline} · {activeSeminar.rigorLevel}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSendSeminarToAudio(activeSeminar)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B365D] bg-stone-100 hover:bg-stone-200 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    Listen as Audio Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleMastered(activeSeminar.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeSeminar.mastered
                        ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-[#1B365D] text-white hover:bg-[#132744]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {activeSeminar.mastered ? 'Seminar Mastered' : 'Mark Seminar Mastered'}
                  </button>
                </div>
              </div>

              <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-stone-900 leading-tight text-balance">
                {activeSeminar.title}
              </h2>
              <p className="mt-2 text-xs text-stone-500 flex items-center gap-1.5">
                <BookMarked className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span>Primary Literature: {activeSeminar.primaryCitation}</span>
              </p>
              <p className="mt-4 text-sm text-stone-700 leading-relaxed max-w-[70ch]">
                {activeSeminar.abstract}
              </p>
            </div>

            {/* Formal Theorems & Axioms */}
            <div className="space-y-4">
              <h3 className="text-base font-bold text-stone-900">
                01. Formal Framework & Definitions
              </h3>
              <div className="divide-y divide-stone-200 border border-stone-200 rounded-lg bg-[#FAF9F6]">
                {activeSeminar.formalFramework.map((item, idx) => (
                  <div key={idx} className="p-5 space-y-2.5">
                    <h4 className="text-sm font-semibold text-stone-900">{item.heading}</h4>
                    <p className="text-sm text-stone-700 leading-relaxed">{item.statement}</p>
                    {item.formula && (
                      <div className="font-mono-tabular text-xs bg-white border border-stone-200 px-3.5 py-2 rounded-md text-[#1B365D] overflow-x-auto">
                        {item.formula}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Vigorous Problem Set & Worked Derivations */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-stone-900">
                  02. Seminar Problem Set & Worked Proofs
                </h3>
                <span className="text-xs text-stone-500">
                  Select a conclusion to verify and inspect derivation
                </span>
              </div>

              <div className="space-y-5">
                {activeSeminar.problems.map((prob, idx) => {
                  const chosen = selectedAnswers[prob.id];
                  const isRevealed = Boolean(revealedDerivations[prob.id] || prob.solvedByUser);
                  const isCorrect = chosen === prob.correctIndex || (prob.solvedByUser && chosen === undefined);

                  return (
                    <div
                      key={prob.id}
                      className="border border-stone-200 rounded-lg p-5 space-y-4 bg-white"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="text-sm font-semibold text-stone-900 leading-relaxed">
                          <span className="font-mono-tabular text-[#1B365D] mr-2">
                            Q{idx + 1}.
                          </span>
                          {prob.prompt}
                        </div>
                        {prob.solvedByUser && (
                          <span className="text-xs font-medium text-emerald-800 whitespace-nowrap shrink-0">
                            Verified
                          </span>
                        )}
                      </div>

                      <div className="space-y-2">
                        {prob.options.map((opt, optIdx) => {
                          const selectedThis = chosen === optIdx;
                          const correctThis = optIdx === prob.correctIndex;
                          let btnStyle =
                            'bg-[#FAF9F6] border-stone-200 text-stone-800 hover:border-stone-400';

                          if (isRevealed && correctThis) {
                            btnStyle = 'bg-emerald-50 border-emerald-600 text-emerald-950 font-medium';
                          } else if (selectedThis && !correctThis) {
                            btnStyle = 'bg-red-50 border-red-400 text-red-900';
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                handleSelectOption(
                                  activeSeminar.id,
                                  prob.id,
                                  optIdx,
                                  prob.correctIndex
                                )
                              }
                              className={`w-full text-left px-4 py-2.5 text-xs sm:text-sm border rounded-md transition-colors ${btnStyle}`}
                            >
                              <span className="font-mono-tabular mr-2 text-stone-500">
                                ({String.fromCharCode(97 + optIdx)})
                              </span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      {isRevealed && (
                        <div className="pt-3 border-t border-stone-200 text-xs sm:text-sm text-stone-700 leading-relaxed">
                          <div className="font-semibold text-stone-900 mb-1">
                            {isCorrect ? 'Formal Derivation (Verified)' : 'Correction & Formal Derivation'}
                          </div>
                          <p>{prob.derivation}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
