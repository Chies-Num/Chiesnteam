import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Search } from 'lucide-react';
import type { CareerGuide, ScholarshipItem } from '../types';

interface OpportunitiesViewProps {
  scholarships: ScholarshipItem[];
  careerGuides: CareerGuide[];
  onToggleBookmark: (id: string) => Promise<void>;
  onToggleApplied: (id: string) => Promise<void>;
}

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  scholarships,
  careerGuides,
  onToggleBookmark,
  onToggleApplied,
}) => {
  const [section, setSection] = useState<'scholarships' | 'career'>('scholarships');
  const [category, setCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);

  const categories = ['All', 'STEM', 'Merit', 'Need-Based', 'International'];

  const filteredScholarships = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scholarships.filter((sch) => {
      if (savedOnly && !sch.bookmarked) return false;
      if (category !== 'All' && sch.category !== category) return false;
      if (!q) return true;
      return (
        sch.title.toLowerCase().includes(q) ||
        sch.provider.toLowerCase().includes(q) ||
        sch.eligibility.toLowerCase().includes(q)
      );
    });
  }, [scholarships, savedOnly, category, searchQuery]);

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return careerGuides;
    return careerGuides.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.topic.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q)
    );
  }, [careerGuides, searchQuery]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header & Section Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            Scholarships & Career Guidance
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            Curated funding deadlines, eligibility checklists, and practical career advice from faculty mentors and industry advisors.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setSection('scholarships')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              section === 'scholarships'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-slate-600 hover:text-stone-900'
            }`}
          >
            Scholarships ({scholarships.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('career')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              section === 'career'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-slate-600 hover:text-stone-900'
            }`}
          >
            Career Advice ({careerGuides.length})
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              section === 'scholarships'
                ? 'Search scholarships, providers, or eligibility...'
                : 'Search career topics, internships, or CVs...'
            }
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>

        {section === 'scholarships' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    category === cat
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-slate-600 hover:text-stone-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                savedOnly
                  ? 'bg-blue-50 border-blue-200 text-blue-800'
                  : 'bg-white border-stone-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {savedOnly ? 'Showing Saved' : 'Saved Only'}
            </button>
          </div>
        )}
      </div>

      {section === 'scholarships' ? (
        filteredScholarships.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-lg p-10 text-center">
            <h3 className="text-base font-semibold text-stone-900">
              No scholarships match these filters
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Clear your search or category filter to view all open student awards.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setSavedOnly(false);
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#1B365D] rounded-lg"
            >
              Show All Scholarships
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredScholarships.map((sch) => (
              <article
                key={sch.id}
                className="bg-white border border-stone-200 rounded-lg p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span>
                      {sch.category} · {sch.provider}
                    </span>
                    <span
                      className={`font-medium tabular-nums ${
                        sch.status === 'applied'
                          ? 'text-emerald-700'
                          : sch.daysLeft <= 20
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {sch.status === 'applied'
                        ? 'Application Tracked'
                        : sch.daysLeft <= 20
                          ? `Closing Soon · ${sch.daysLeft}d left`
                          : `Due ${sch.deadline}`}
                    </span>
                  </div>

                  <h2 className="mt-2 text-xl font-bold text-stone-900 text-balance">
                    {sch.title}
                  </h2>
                  <div className="mt-1 font-mono-tabular text-sm font-semibold text-[#1B365D]">
                    {sch.amount}
                  </div>

                  <p className="mt-3 text-sm text-slate-700 leading-relaxed">{sch.summary}</p>
                  <p className="mt-2 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Eligibility:</span>{' '}
                    {sch.eligibility}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="text-xs font-semibold text-stone-900">
                      Required Documents
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600">
                      {sch.checklist.map((item, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <span className="font-mono-tabular text-slate-400">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(sch.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      sch.bookmarked
                        ? 'bg-slate-100 text-stone-900'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${sch.bookmarked ? 'fill-slate-900' : ''}`}
                    />
                    {sch.bookmarked ? 'Bookmarked' : 'Bookmark'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleApplied(sch.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                      sch.status === 'applied'
                        ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-[#1B365D] text-white hover:bg-[#132744]'
                    }`}
                  >
                    {sch.status === 'applied' && <Check className="w-3.5 h-3.5" />}
                    {sch.status === 'applied' ? 'Marked as Applied' : 'Track Application'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {filteredGuides.map((guide) => (
            <article
              key={guide.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="text-xs text-slate-500">
                  {guide.topic} · {guide.readTimeMinutes} min read · {guide.publishedAt}
                </div>
                <h2 className="mt-2 text-xl font-bold text-slate-900 leading-snug text-balance">
                  {guide.title}
                </h2>
                <p className="mt-3 text-sm text-slate-700 leading-relaxed">{guide.summary}</p>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-900">Action Playbook</div>
                  <ol className="mt-2.5 space-y-2.5 text-xs text-slate-600 leading-relaxed">
                    {guide.actionSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono-tabular font-semibold text-blue-700">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 text-xs">
                <div className="font-semibold text-slate-900">{guide.authorName}</div>
                <div className="text-slate-500">{guide.authorRole}</div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
