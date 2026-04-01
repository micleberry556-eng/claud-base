import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  type Project,
  type ProjectFile,
  loadProjects,
  saveProjects,
  updateProject,
} from "../store/projects";
import { highlightCode } from "../store/highlight";
import { validateProject, type ValidationIssue } from "../store/validator";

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
// File tree
// ---------------------------------------------------------------------------
function FileTree({
  files,
  activeFile,
  onSelect,
}: {
  files: ProjectFile[];
  activeFile: string;
  onSelect: (path: string) => void;
}) {
  return (
    <div className="editor-filetree">
      <div className="filetree-header">Files</div>
      {files.map((f) => (
        <button
          key={f.path}
          className={`filetree-item${f.path === activeFile ? " active" : ""}`}
          onClick={() => onSelect(f.path)}
        >
          <Icon d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <span>{f.path}</span>
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Validation panel
// ---------------------------------------------------------------------------
function ValidationPanel({
  issues,
  onClickIssue,
}: {
  issues: ValidationIssue[];
  onClickIssue: (issue: ValidationIssue) => void;
}) {
  const errors = issues.filter((i) => i.severity === "error").length;
  const warnings = issues.filter((i) => i.severity === "warning").length;
  const infos = issues.filter((i) => i.severity === "info").length;

  return (
    <div className="validation-panel">
      <div className="validation-header">
        <span className="validation-title">Validation</span>
        <div className="validation-counts">
          {errors > 0 && <span className="badge badge-error">{errors} errors</span>}
          {warnings > 0 && <span className="badge badge-warning">{warnings} warnings</span>}
          {infos > 0 && <span className="badge badge-accent">{infos} info</span>}
          {issues.length === 0 && <span className="badge badge-success">No issues</span>}
        </div>
      </div>
      <div className="validation-list">
        {issues.map((issue) => (
          <button
            key={issue.id}
            className={`validation-item severity-${issue.severity}`}
            onClick={() => onClickIssue(issue)}
          >
            <span className="validation-icon">
              {issue.severity === "error" ? "E" : issue.severity === "warning" ? "W" : "I"}
            </span>
            <div className="validation-detail">
              <span className="validation-msg">{issue.message}</span>
              <span className="validation-loc">
                {issue.file}:{issue.line}:{issue.column} [{issue.rule}]
              </span>
            </div>
            {issue.fix && <span className="validation-fix-badge">Fix</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Editor page
// ---------------------------------------------------------------------------
export function EditorPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>(loadProjects);
  const project = projects.find((p) => p.id === projectId);

  const [activeFilePath, setActiveFilePath] = useState(project?.files[0]?.path ?? "");
  const [issues, setIssues] = useState<ValidationIssue[]>(project?.issues ?? []);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);

  const activeFile = project?.files.find((f) => f.path === activeFilePath);

  // Sync scroll between textarea and highlight overlay.
  const syncScroll = useCallback(() => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }, []);

  // Save projects to localStorage.
  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  if (!project) {
    return (
      <div className="page">
        <h1>Project not found</h1>
        <button className="btn-primary" onClick={() => navigate("/projects")}>
          Back to Projects
        </button>
      </div>
    );
  }

  const updateFileContent = (content: string) => {
    const updatedFiles = project.files.map((f) =>
      f.path === activeFilePath ? { ...f, content } : f,
    );
    const updatedProject = { ...project, files: updatedFiles };
    setProjects((prev) => updateProject(prev, updatedProject));
  };

  const runValidation = () => {
    const result = validateProject(project);
    setIssues(result);
    const updatedProject = { ...project, issues: result };
    setProjects((prev) => updateProject(prev, updatedProject));
  };

  const applyFix = (issue: ValidationIssue) => {
    if (!issue.fix) return;
    const file = project.files.find((f) => f.path === issue.file);
    if (!file) return;

    const lines = file.content.split("\n");
    if (issue.line > 0 && issue.line <= lines.length) {
      lines[issue.line - 1] = issue.fix;
    }
    const updatedFiles = project.files.map((f) =>
      f.path === issue.file ? { ...f, content: lines.join("\n") } : f,
    );
    const updatedProject = { ...project, files: updatedFiles };
    setProjects((prev) => updateProject(prev, updatedProject));
    // Re-validate after fix.
    setTimeout(() => {
      const result = validateProject({ ...updatedProject });
      setIssues(result);
      setProjects((prev) => updateProject(prev, { ...updatedProject, issues: result }));
    }, 100);
  };

  const handleIssueClick = (issue: ValidationIssue) => {
    setActiveFilePath(issue.file);
    if (issue.fix) {
      applyFix(issue);
    }
  };

  return (
    <div className="editor-page">
      {/* ---- Toolbar ---- */}
      <div className="editor-toolbar">
        <button className="btn-ghost" onClick={() => navigate("/projects")}>
          <Icon d="M15 18l-6-6 6-6" /> Projects
        </button>
        <span className="editor-project-name">{project.name}</span>
        <div className="editor-toolbar-actions">
          <button className="btn-primary" onClick={runValidation}>
            Validate
          </button>
        </div>
      </div>

      <div className="editor-body">
        {/* ---- File tree ---- */}
        <FileTree
          files={project.files}
          activeFile={activeFilePath}
          onSelect={setActiveFilePath}
        />

        {/* ---- Code area ---- */}
        <div className="editor-code-area">
          {activeFile ? (
            <div className="editor-code-wrapper">
              {/* Line numbers */}
              <div className="editor-line-numbers">
                {activeFile.content.split("\n").map((_, i) => (
                  <span key={i}>{i + 1}</span>
                ))}
              </div>

              {/* Highlight overlay */}
              <pre
                ref={highlightRef}
                className="editor-highlight"
                dangerouslySetInnerHTML={{
                  __html: highlightCode(activeFile.content, activeFile.language),
                }}
              />

              {/* Editable textarea */}
              <textarea
                ref={textareaRef}
                className="editor-textarea"
                value={activeFile.content}
                onChange={(e) => updateFileContent(e.target.value)}
                onScroll={syncScroll}
                spellCheck={false}
              />
            </div>
          ) : (
            <div className="editor-empty">Select a file to edit</div>
          )}
        </div>

        {/* ---- Validation panel ---- */}
        <ValidationPanel issues={issues} onClickIssue={handleIssueClick} />
      </div>
    </div>
  );
}
