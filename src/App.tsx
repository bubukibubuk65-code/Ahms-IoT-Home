import { useEffect, useState } from 'react';
import { ExploreProjectsView } from './components/ExploreProjectsView';
import { HomeView } from './components/HomeView';
import { LearningCenterView } from './components/LearningCenterView';
import { MyProjectsView } from './components/MyProjectsView';
import { AppSection, Navbar } from './components/Navbar';
import { WorkspaceView } from './components/workspace/WorkspaceView';
import { PROJECT_CATALOG } from './data/projects';
import { CircuitProject, IoTCategory } from './engine/types';
import {
  cloneProjectAsNew,
  deleteSavedProject,
  loadSavedProjects,
  saveProjectToStorage,
} from './utils/projectStorage';

function createGuidedStarterFromTemplate(template: CircuitProject): CircuitProject {
  return {
    ...JSON.parse(JSON.stringify(template)),
    components: [],
    wires: [],
  };
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [exploreCategory, setExploreCategory] = useState<'All' | IoTCategory>('All');
  const [referenceTemplate, setReferenceTemplate] = useState<CircuitProject>(
    () => PROJECT_CATALOG[0]
  );
  const [activeProject, setActiveProject] = useState<CircuitProject>(() =>
    createGuidedStarterFromTemplate(PROJECT_CATALOG[0])
  );
  const [savedProjects, setSavedProjects] = useState<CircuitProject[]>(() => loadSavedProjects());
  const [darkMode, setDarkMode] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  const openTemplateProject = (projectId: string) => {
    const found = PROJECT_CATALOG.find((p) => p.id === projectId) ?? PROJECT_CATALOG[0];
    setReferenceTemplate(found);
    setActiveProject(createGuidedStarterFromTemplate(found));
    setActiveSection('workspace');
  };

  const handleSaveProject = (updated: CircuitProject) => {
    const target: CircuitProject = updated.isCustom
      ? updated
      : cloneProjectAsNew(updated, updated.name);
    const nextList = saveProjectToStorage(target);
    setSavedProjects(nextList);
    setActiveProject(target);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        activeSection={activeSection}
        onNavigate={(sec) => {
          if (sec === 'explore') setExploreCategory('All');
          setActiveSection(sec);
        }}
        onLaunchStarter={() => setActiveSection('workspace')}
      />

      <main className="flex-1">
        {activeSection === 'home' && (
          <HomeView
            onOpenProject={openTemplateProject}
            onExploreCategory={(cat) => {
              setExploreCategory(cat ?? 'All');
              setActiveSection('explore');
            }}
            onOpenLearning={() => setActiveSection('learning')}
          />
        )}

        {activeSection === 'explore' && (
          <ExploreProjectsView
            key={exploreCategory}
            initialCategory={exploreCategory}
            onOpenProject={openTemplateProject}
          />
        )}

        {activeSection === 'workspace' && (
          <WorkspaceView
            project={activeProject}
            referenceTemplate={referenceTemplate}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onSaveProject={handleSaveProject}
          />
        )}

        {activeSection === 'learning' && (
          <LearningCenterView onOpenProject={openTemplateProject} />
        )}

        {activeSection === 'my-projects' && (
          <MyProjectsView
            savedProjects={savedProjects}
            onOpenSavedProject={(proj) => {
              const matchedTemplate =
                PROJECT_CATALOG.find((t) => proj.id.startsWith(t.id)) ?? PROJECT_CATALOG[0];
              setReferenceTemplate(matchedTemplate);
              setActiveProject(JSON.parse(JSON.stringify(proj)));
              setActiveSection('workspace');
            }}
            onDuplicateProject={(proj) => {
              const dup = cloneProjectAsNew(proj);
              setSavedProjects(saveProjectToStorage(dup));
            }}
            onDeleteProject={(id) => {
              setSavedProjects(deleteSavedProject(id));
            }}
            onExploreTemplates={() => {
              setExploreCategory('All');
              setActiveSection('explore');
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>AhmsIoTHome — Interactive IoT Development & Learning Platform</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveSection('explore')}
              className="hover:text-slate-900 dark:hover:text-slate-200"
            >
              Project Catalog
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('learning')}
              className="hover:text-slate-900 dark:hover:text-slate-200"
            >
              Learning Center
            </button>
            <button
              type="button"
              onClick={() => openTemplateProject('traffic-light-controller')}
              className="hover:text-slate-900 dark:hover:text-slate-200"
            >
              Traffic Light Lab
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
