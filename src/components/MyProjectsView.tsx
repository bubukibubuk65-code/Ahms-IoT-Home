import React from 'react';
import { ArrowRight, Copy, Download, FolderOpen, Trash2 } from 'lucide-react';
import { CircuitProject } from '../engine/types';

interface MyProjectsViewProps {
  savedProjects: CircuitProject[];
  onOpenSavedProject: (project: CircuitProject) => void;
  onDuplicateProject: (project: CircuitProject) => void;
  onDeleteProject: (id: string) => void;
  onExploreTemplates: () => void;
}

export const MyProjectsView: React.FC<MyProjectsViewProps> = ({
  savedProjects,
  onOpenSavedProject,
  onDuplicateProject,
  onDeleteProject,
  onExploreTemplates,
}) => {
  const handleExportJson = (proj: CircuitProject) => {
    const blob = new Blob([JSON.stringify(proj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            My Projects
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Revisit your saved IoT experiments, duplicate wiring configurations, or export circuit
            JSON.
          </p>
        </div>

        <button
          type="button"
          onClick={onExploreTemplates}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          Browse Templates
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {savedProjects.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
          <FolderOpen className="h-10 w-10 text-slate-400" />
          <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
            No saved experiments yet
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Open any starter circuit in the Workspace, customize its wiring or timing logic, and
            click Save to store it here.
          </p>
          <button
            type="button"
            onClick={onExploreTemplates}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            Start from a Project Template
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {savedProjects.map((proj) => (
            <div
              key={proj.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{proj.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{proj.difficulty}</span>
                  {proj.updatedAt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(proj.updatedAt).toLocaleDateString()}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {proj.name}
                </h2>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  {proj.components.length} components · {proj.wires.length} wires
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenSavedProject(proj)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDuplicateProject(proj)}
                    title="Duplicate project"
                    className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportJson(proj)}
                    title="Export circuit JSON"
                    className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(proj.id)}
                    title="Delete project"
                    className="rounded-md border border-slate-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
