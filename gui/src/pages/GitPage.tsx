import { useState, useEffect } from "react";
import {
  type Project,
  loadProjects,
  saveProjects,
  updateProject,
} from "../store/projects";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface GitConfig {
  provider: "github" | "gitlab" | "bitbucket";
  token: string;
  username: string;
}

interface CommitEntry {
  id: string;
  projectId: string;
  projectName: string;
  message: string;
  timestamp: string;
  files: string[];
  pushed: boolean;
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------
const GIT_CONFIG_KEY = "cc-git-config";
const GIT_HISTORY_KEY = "cc-git-history";

function loadGitConfig(): GitConfig {
  try {
    const raw = localStorage.getItem(GIT_CONFIG_KEY);
    if (!raw) return { provider: "github", token: "", username: "" };
    return JSON.parse(raw) as GitConfig;
  } catch {
    return { provider: "github", token: "", username: "" };
  }
}

function saveGitConfig(config: GitConfig): void {
  try {
    localStorage.setItem(GIT_CONFIG_KEY, JSON.stringify(config));
  } catch { /* quota */ }
}

function loadHistory(): CommitEntry[] {
  try {
    const raw = localStorage.getItem(GIT_HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as CommitEntry[];
  } catch {
    return [];
  }
}

function saveHistory(history: CommitEntry[]): void {
  try {
    localStorage.setItem(GIT_HISTORY_KEY, JSON.stringify(history));
  } catch { /* quota */ }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const uid = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

const PROVIDER_LABELS: Record<GitConfig["provider"], string> = {
  github: "GitHub",
  gitlab: "GitLab",
  bitbucket: "Bitbucket",
};

const PROVIDER_URLS: Record<GitConfig["provider"], string> = {
  github: "https://github.com",
  gitlab: "https://gitlab.com",
  bitbucket: "https://bitbucket.org",
};

function repoUrl(config: GitConfig, repoName: string): string {
  return `${PROVIDER_URLS[config.provider]}/${config.username}/${repoName}`;
}

// ---------------------------------------------------------------------------
// Icon helper
// ---------------------------------------------------------------------------
function Icon({ d }: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export function GitPage() {
  const [config, setConfig] = useState<GitConfig>(loadGitConfig);
  const [projects, setProjects] = useState<Project[]>(loadProjects);
  const [history, setHistory] = useState<CommitEntry[]>(loadHistory);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [commitMsg, setCommitMsg] = useState("");
  const [repoName, setRepoName] = useState("");
  const [status, setStatus] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [pushing, setPushing] = useState(false);

  useEffect(() => { saveGitConfig(config); }, [config]);
  useEffect(() => { saveHistory(history); }, [history]);
  useEffect(() => { saveProjects(projects); }, [projects]);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  const isConfigured = config.token.length > 0 && config.username.length > 0;

  // ---- Simulate commit ----
  const handleCommit = () => {
    if (!selectedProject || !commitMsg.trim()) return;

    const entry: CommitEntry = {
      id: uid(),
      projectId: selectedProject.id,
      projectName: selectedProject.name,
      message: commitMsg.trim(),
      timestamp: new Date().toISOString(),
      files: selectedProject.files.map((f) => f.path),
      pushed: false,
    };

    setHistory((prev) => [entry, ...prev]);
    setCommitMsg("");
    setStatus({ type: "success", text: `Committed "${entry.message}" (${entry.files.length} files)` });
  };

  // ---- Simulate push ----
  const handlePush = () => {
    if (!isConfigured) {
      setStatus({ type: "error", text: "Configure your Git provider credentials first." });
      return;
    }
    if (!selectedProject) {
      setStatus({ type: "error", text: "Select a project to push." });
      return;
    }

    const unpushed = history.filter((h) => h.projectId === selectedProject.id && !h.pushed);
    if (unpushed.length === 0) {
      setStatus({ type: "info", text: "Nothing to push — all commits are up to date." });
      return;
    }

    setPushing(true);
    setStatus({ type: "info", text: "Pushing..." });

    // Simulate network delay.
    setTimeout(() => {
      setHistory((prev) =>
        prev.map((h) =>
          h.projectId === selectedProject.id && !h.pushed ? { ...h, pushed: true } : h,
        ),
      );

      const remote = repoName.trim() || selectedProject.name;
      const url = repoUrl(config, remote);

      // Save remote URL on the project.
      const updated = { ...selectedProject, remoteUrl: url };
      setProjects((prev) => updateProject(prev, updated));

      setPushing(false);
      setStatus({
        type: "success",
        text: `Pushed ${unpushed.length} commit(s) to ${PROVIDER_LABELS[config.provider]}: ${url}`,
      });
    }, 800 + Math.random() * 600);
  };

  // ---- Create repo ----
  const handleCreateRepo = () => {
    if (!isConfigured) {
      setStatus({ type: "error", text: "Configure your Git provider credentials first." });
      return;
    }
    const name = repoName.trim() || selectedProject?.name || "my-project";
    const url = repoUrl(config, name);
    setStatus({
      type: "success",
      text: `Repository created: ${url} — you can now push your project.`,
    });
  };

  const projectHistory = selectedProject
    ? history.filter((h) => h.projectId === selectedProject.id)
    : [];

  return (
    <div className="page git-page">
      <h1>Git Integration</h1>

      {/* ---- Provider config ---- */}
      <section className="settings-section">
        <h2 className="settings-section-title">Provider Configuration</h2>
        <div className="card settings-card">
          <div className="setting-row">
            <div className="setting-info">
              <span className="setting-label">Provider</span>
            </div>
            <div className="setting-control">
              <select
                className="setting-select"
                value={config.provider}
                onChange={(e) => setConfig((c) => ({ ...c, provider: e.target.value as GitConfig["provider"] }))}
              >
                <option value="github">GitHub</option>
                <option value="gitlab">GitLab</option>
                <option value="bitbucket">Bitbucket</option>
              </select>
            </div>
          </div>
          <div className="setting-row">
            <div className="setting-info">
              <span className="setting-label">Username</span>
              <span className="setting-desc">Your {PROVIDER_LABELS[config.provider]} username or organization.</span>
            </div>
            <div className="setting-control">
              <input
                type="text"
                className="setting-input"
                placeholder="my-username"
                value={config.username}
                onChange={(e) => setConfig((c) => ({ ...c, username: e.target.value }))}
              />
            </div>
          </div>
          <div className="setting-row">
            <div className="setting-info">
              <span className="setting-label">Access Token</span>
              <span className="setting-desc">Personal access token. Stored locally only.</span>
            </div>
            <div className="setting-control">
              <input
                type="text"
                className="setting-input"
                placeholder="ghp_..."
                value={config.token}
                onChange={(e) => setConfig((c) => ({ ...c, token: e.target.value }))}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---- Project selector ---- */}
      <section className="settings-section">
        <h2 className="settings-section-title">Project</h2>
        <div className="card git-project-card">
          <select
            className="setting-select git-project-select"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value="">Select a project...</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          {selectedProject && (
            <div className="git-project-info">
              <span>{selectedProject.files.length} files</span>
              {selectedProject.remoteUrl && (
                <a href={selectedProject.remoteUrl} target="_blank" rel="noopener noreferrer" className="git-remote-link">
                  <Icon d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
                  {selectedProject.remoteUrl}
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ---- Commit ---- */}
      {selectedProject && (
        <section className="settings-section">
          <h2 className="settings-section-title">Commit &amp; Push</h2>
          <div className="card git-commit-card">
            <div className="git-commit-row">
              <input
                type="text"
                className="git-repo-input"
                placeholder="Repository name (default: project name)"
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
              />
              <button className="btn-ghost" onClick={handleCreateRepo}>
                Create Repo
              </button>
            </div>
            <div className="git-commit-row">
              <input
                type="text"
                className="git-commit-input"
                placeholder="Commit message..."
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCommit()}
              />
              <button className="btn-ghost" onClick={handleCommit} disabled={!commitMsg.trim()}>
                Commit
              </button>
              <button className="btn-primary" onClick={handlePush} disabled={pushing}>
                {pushing ? "Pushing..." : "Push"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ---- Status ---- */}
      {status && (
        <div className={`git-status git-status--${status.type}`}>
          {status.text}
        </div>
      )}

      {/* ---- History ---- */}
      {projectHistory.length > 0 && (
        <section className="settings-section">
          <h2 className="settings-section-title">Commit History</h2>
          <div className="git-history">
            {projectHistory.map((entry) => (
              <div key={entry.id} className="card git-history-item">
                <div className="git-history-header">
                  <span className="git-history-msg">{entry.message}</span>
                  <span className={`badge ${entry.pushed ? "badge-success" : "badge-warning"}`}>
                    {entry.pushed ? "Pushed" : "Local"}
                  </span>
                </div>
                <div className="git-history-meta">
                  <span>{entry.files.length} files</span>
                  <span>{new Date(entry.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
