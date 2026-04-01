// ---------------------------------------------------------------------------
// Project store — persisted to localStorage, manages all user projects.
// ---------------------------------------------------------------------------

export type ProjectType = "website" | "ecommerce" | "social" | "webapp";

export interface ProjectFile {
  /** Relative path, e.g. "src/index.html" */
  path: string;
  content: string;
  language: string;
}

export interface ValidationIssue {
  id: string;
  file: string;
  line: number;
  column: number;
  severity: "error" | "warning" | "info";
  message: string;
  rule: string;
  fix?: string;
}

export interface Project {
  id: string;
  name: string;
  type: ProjectType;
  createdAt: string;
  updatedAt: string;
  files: ProjectFile[];
  /** GitHub/GitLab remote URL, if connected. */
  remoteUrl: string;
  /** Last validation results. */
  issues: ValidationIssue[];
}

const STORAGE_KEY = "cc-projects";

// ---------------------------------------------------------------------------
// CRUD helpers
// ---------------------------------------------------------------------------

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Project[];
  } catch {
    return [];
  }
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    /* quota exceeded */
  }
}

export function createProject(name: string, type: ProjectType, files: ProjectFile[]): Project {
  return {
    id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    name,
    type,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    files,
    remoteUrl: "",
    issues: [],
  };
}

export function deleteProject(projects: Project[], id: string): Project[] {
  return projects.filter((p) => p.id !== id);
}

export function updateProject(projects: Project[], updated: Project): Project[] {
  return projects.map((p) =>
    p.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : p,
  );
}

// ---------------------------------------------------------------------------
// Display helpers
// ---------------------------------------------------------------------------

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  website: "Website",
  ecommerce: "E-Commerce Store",
  social: "Social Network",
  webapp: "Web Application",
};

export const PROJECT_TYPE_ICONS: Record<ProjectType, string> = {
  website: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2v10a1 1 0 01-1 1h-3m-4 0h4",
  ecommerce: "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.3 2.3c-.5.5-.1 1.4.6 1.4H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z",
  social: "M17 20h5v-2a3 3 0 00-5.4-1.7M17 20H7m10 0v-2c0-.7-.1-1.3-.4-1.9M7 20H2v-2a3 3 0 015.4-1.7M7 20v-2c0-.7.1-1.3.4-1.9m0 0a5.5 5.5 0 019.2 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  webapp: "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
};
