import { CircuitProject } from '../engine/types';

const STORAGE_KEY = 'circuittwin_saved_projects_v1';

export function loadSavedProjects(): CircuitProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveProjectToStorage(project: CircuitProject): CircuitProject[] {
  const existing = loadSavedProjects();
  const stamp = new Date().toISOString();
  const normalized: CircuitProject = {
    ...project,
    isCustom: true,
    updatedAt: stamp,
  };
  const idx = existing.findIndex((p) => p.id === normalized.id);
  const next =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? normalized : p))
      : [normalized, ...existing];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function deleteSavedProject(id: string): CircuitProject[] {
  const existing = loadSavedProjects();
  const next = existing.filter((p) => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function cloneProjectAsNew(project: CircuitProject, customName?: string): CircuitProject {
  const uniqueSuffix = Math.random().toString(36).slice(2, 7);
  return {
    ...JSON.parse(JSON.stringify(project)),
    id: `${project.id}-${uniqueSuffix}`,
    name: customName || `${project.name} (Copy)`,
    isCustom: true,
    updatedAt: new Date().toISOString(),
  };
}
