import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, ChevronRight, Cpu } from 'lucide-react';
import { IOT_CATEGORIES, PROJECT_CATALOG } from '../data/projects';
import { IoTCategory } from '../engine/types';

interface HomeViewProps {
  onOpenProject: (projectId: string) => void;
  onExploreCategory: (category?: IoTCategory) => void;
  onOpenLearning: () => void;
}

const ResilientImage: React.FC<{
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}> = ({ src, alt, fallbackTitle, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 p-4 text-center text-slate-300 ${className}`}
      >
        <Cpu className="mb-2 h-7 w-7 text-sky-400" />
        <span className="text-xs font-medium">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

function getCategoryImage(category: IoTCategory): { src: string; alt: string } {
  if (category === 'Smart Agriculture' || category === 'Smart Environment') {
    return {
      src: '/src/assets/images/spotlight_smart_agri_1796040761370.jpg',
      alt: 'Smart agriculture and environmental monitoring system',
    };
  }
  if (category === 'Smart Cities' || category === 'Smart Lighting') {
    return {
      src: '/src/assets/images/spotlight_smart_city_1796040760915.jpg',
      alt: 'Smart city intersection with connected traffic signals and street systems',
    };
  }
  return {
    src: '/src/assets/images/hero_iot_workbench_1796040760898.jpg',
    alt: 'IoT electronics workbench with microcontroller, breadboard, and real-world scale model',
  };
}

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenProject,
  onExploreCategory,
  onOpenLearning,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<IoTCategory>(IOT_CATEGORIES[0]);

  const categoryProjects = useMemo(
    () => PROJECT_CATALOG.filter((p) => p.category === selectedCategory),
    [selectedCategory]
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string>(PROJECT_CATALOG[0].id);

  const activeProject = useMemo(() => {
    return (
      categoryProjects.find((p) => p.id === selectedProjectId) ??
      categoryProjects[0] ??
      PROJECT_CATALOG[0]
    );
  }, [categoryProjects, selectedProjectId]);

  const previewImage = getCategoryImage(selectedCategory);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            AhmsIoTHome Interactive IoT Lab
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Select a domain and experiment from the list to wire components, write Arduino C++, and
            watch the synchronized real-world twin.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenLearning}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Learning Guides
          </button>
          <button
            type="button"
            onClick={() => onOpenProject('traffic-light-controller')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap"
          >
            Open Traffic Light Lab
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Single-Screen Clickable Master-Detail List Console */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Column 1: 8 Clickable IoT Domains */}
        <section className="lg:col-span-3 flex flex-col rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
              IoT Domains (8)
            </h2>
            <button
              type="button"
              onClick={() => onExploreCategory()}
              className="text-[11px] font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400"
            >
              All 18
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {IOT_CATEGORIES.map((category) => {
              const count = PROJECT_CATALOG.filter((p) => p.category === category).length;
              const isSelected = category === selectedCategory;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(category);
                    const first = PROJECT_CATALOG.find((p) => p.category === category);
                    if (first) setSelectedProjectId(first.id);
                  }}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white dark:bg-sky-600'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate pr-2">{category}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isSelected ? 'text-slate-300 dark:text-sky-100' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Column 2: Clickable Experiments List for Selected Domain */}
        <section className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
              {selectedCategory}
            </h2>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {categoryProjects.length} experiments
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {categoryProjects.map((proj) => {
              const isSelected = proj.id === activeProject.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setSelectedProjectId(proj.id)}
                  className={`flex items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/60 dark:border-sky-600 dark:bg-sky-950/30'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{proj.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{proj.components.length} parts</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{proj.wires.length} wires</span>
                    </div>
                    <div className="mt-1 truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {proj.name}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                      {proj.summary}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onExploreCategory(selectedCategory)}
            className="mt-auto pt-3 text-left text-xs font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-400"
          >
            Filter in Explore View →
          </button>
        </section>

        {/* Column 3: Active Experiment Preview & Instant Launch */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="aspect-[16/9] max-h-[210px] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900 dark:border-slate-800">
              <ResilientImage
                src={previewImage.src}
                alt={previewImage.alt}
                fallbackTitle={activeProject.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{activeProject.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeProject.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>DIY Guide + C++ Sketch</span>
            </div>

            <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              {activeProject.name}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {activeProject.summary}
            </p>

            <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                What you will build & verify
              </div>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                {activeProject.learningGoals.map((goal, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-sky-600 dark:text-sky-400">0{idx + 1}.</span>
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Dual-view synchronized circuit & real-world twin
            </span>
            <button
              type="button"
              onClick={() => onOpenProject(activeProject.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap"
            >
              Start DIY Experiment
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
