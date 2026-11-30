import React, { useState } from 'react';
import { ArrowRight, CheckSquare, Square } from 'lucide-react';
import { LEARNING_MODULES } from '../data/tutorials';

interface LearningCenterViewProps {
  onOpenProject: (projectId: string) => void;
}

export const LearningCenterView: React.FC<LearningCenterViewProps> = ({ onOpenProject }) => {
  const [selectedModuleId, setSelectedModuleId] = useState<string>(LEARNING_MODULES[0].id);
  const [completedChecklist, setCompletedChecklist] = useState<Record<string, boolean>>({});

  const activeModule =
    LEARNING_MODULES.find((m) => m.id === selectedModuleId) ?? LEARNING_MODULES[0];

  const toggleItem = (key: string) => {
    setCompletedChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Learning Center
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Master breadboard continuity, current-limiting resistors, LED polarity, and sensor-driven
          automation with interactive experiments.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Curriculum Sidebar */}
        <aside className="lg:col-span-4 flex flex-col gap-3">
          {LEARNING_MODULES.map((mod) => {
            const isSelected = mod.id === activeModule.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedModuleId(mod.id)}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-sky-500 bg-white dark:border-sky-600 dark:bg-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{mod.chapter}</span>
                  <span aria-hidden="true">·</span>
                  <span>{mod.duration}</span>
                </div>
                <div className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                  {mod.title}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{mod.level}</div>
              </button>
            );
          })}
        </aside>

        {/* Active Module Content */}
        <main className="lg:col-span-8 flex flex-col gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
              {activeModule.chapter} · {activeModule.level} · {activeModule.duration}
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {activeModule.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activeModule.overview}
            </p>
          </div>

          <div className="flex flex-col gap-5">
            {activeModule.steps.map((step, idx) => (
              <div
                key={step.id}
                className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-slate-400">Step 0{idx + 1}</div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {step.title}
                    </h3>
                  </div>

                  {step.recommendedProjectId && (
                    <button
                      type="button"
                      onClick={() => onOpenProject(step.recommendedProjectId!)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap"
                    >
                      Try in Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {step.summary}
                </p>

                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200">
                  Key Rule: {step.keyConcept}
                </div>

                <div className="mt-4 space-y-2">
                  {step.checklist.map((item, cIdx) => {
                    const key = `${step.id}-${cIdx}`;
                    const checked = Boolean(completedChecklist[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleItem(key)}
                        className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className={checked ? 'line-through opacity-60' : ''}>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};
