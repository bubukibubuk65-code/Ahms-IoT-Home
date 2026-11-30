import React, { useMemo, useState } from 'react';
import { ArrowRight, ChevronRight, Search } from 'lucide-react';
import { IOT_CATEGORIES, PROJECT_CATALOG } from '../data/projects';
import { generateDefaultCppSketch } from '../engine/cppTemplates';
import { DifficultyLevel, IoTCategory } from '../engine/types';

interface ExploreProjectsViewProps {
  initialCategory?: IoTCategory | 'All';
  onOpenProject: (projectId: string) => void;
}

const DIFFICULTIES: ('All' | DifficultyLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export const ExploreProjectsView: React.FC<ExploreProjectsViewProps> = ({
  initialCategory = 'All',
  onOpenProject,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | IoTCategory>(initialCategory);
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | DifficultyLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROJECT_CATALOG.filter((proj) => {
      if (selectedCategory !== 'All' && proj.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'All' && proj.difficulty !== selectedDifficulty) return false;
      if (
        q &&
        !proj.name.toLowerCase().includes(q) &&
        !proj.summary.toLowerCase().includes(q) &&
        !proj.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [selectedCategory, selectedDifficulty, searchQuery]);

  const [selectedId, setSelectedId] = useState<string>(PROJECT_CATALOG[0].id);

  const activeProject = useMemo(() => {
    return filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? null;
  }, [filtered, selectedId]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      {/* Compact Header + Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Explore IoT Experiments
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Click any item in the list to inspect its components and C++ sketch before opening.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56 sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as 'All' | IoTCategory)}
            aria-label="Filter by IoT category"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="All">All 8 Categories</option>
            {IOT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-900">
            {DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setSelectedDifficulty(diff)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  selectedDifficulty === diff
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compact Two-Pane Clickable List + Detail */}
      {filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No matching IoT projects found.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSelectedDifficulty('All');
              setSearchQuery('');
            }}
            className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-sky-600"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Clickable Project List */}
          <div className="lg:col-span-6 flex flex-col rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between px-2 py-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Click to preview</span>
              <span className="tabular-nums">
                {filtered.length} of {PROJECT_CATALOG.length} projects
              </span>
            </div>
            <div className="max-h-[520px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
              {filtered.map((proj) => {
                const isSelected = activeProject?.id === proj.id;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setSelectedId(proj.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-sky-50/80 dark:bg-sky-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {proj.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{proj.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{proj.components.length} parts</span>
                      </div>
                    </div>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Project Details & C++ Preview */}
          {activeProject && (
            <div className="lg:col-span-6 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{activeProject.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProject.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeProject.wires.length} connections</span>
                </div>

                <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {activeProject.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeProject.summary}
                </p>

                <div className="mt-4">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Learning Objectives
                  </div>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {activeProject.learningGoals.map((g, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono text-sky-600 dark:text-sky-400">0{i + 1}.</span>
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Starter Arduino C++ Preview
                  </div>
                  <pre className="mt-1.5 max-h-44 overflow-y-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-200 dark:border-slate-800">
                    {generateDefaultCppSketch(activeProject.logic)}
                  </pre>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenProject(activeProject.id)}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
                >
                  Open DIY Experiment in Workspace
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
