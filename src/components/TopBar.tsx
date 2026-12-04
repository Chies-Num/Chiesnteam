import React from 'react';
import type { NavTab } from '../types';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenShareNote: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'feed', label: 'Feed' },
  { id: 'projects', label: 'Projects' },
  { id: 'library', label: 'Library' },
  { id: 'opportunities', label: 'Opportunities' },
  { id: 'progress', label: 'Progress' },
];

export const TopBar: React.FC<TopBarProps> = ({ activeTab, onSelectTab, onOpenShareNote }) => {
  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('feed')}
          className="font-display text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B365D]"
        >
          Scholaria
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1B365D] ${
                  isActive
                    ? 'border-[#1B365D] text-stone-900 font-semibold'
                    : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-stone-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenShareNote}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1B365D] hover:bg-[#132744] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
          >
            Share Note
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto border-t border-stone-200"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-stone-200 text-stone-900 font-semibold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
