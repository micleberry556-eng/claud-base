import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  type Project,
  type ProjectType,
  loadProjects,
  saveProjects,
  createProject,
  deleteProject,
  PROJECT_TYPE_LABELS,
  PROJECT_TYPE_ICONS,
} from "../store/projects";
import { getTemplateFiles } from "../store/templates";

// ---------------------------------------------------------------------------
// Icon helper
// ---------------------------------------------------------------------------
function Icon({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// New-project modal
// ---------------------------------------------------------------------------
function NewProjectModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string, type: ProjectType) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<ProjectType>("website");

  const handleCreate = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed, type);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">New Project</h2>

        <label className="modal-label">Project Name</label>
        <input
          type="text"
          className="modal-input"
          placeholder="my-awesome-project"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          autoFocus
        />

        <label className="modal-label">Project Type</label>
        <div className="template-grid">
          {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map((t) => (
            <button
              key={t}
              className={`template-card${type === t ? " selected" : ""}`}
              onClick={() => setType(t)}
            >
              <Icon d={PROJECT_TYPE_ICONS[t]} />
              <span>{PROJECT_TYPE_LABELS[t]}</span>
            </button>
          ))}
        </div>

        <div className="modal-actions">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleCreate} disabled={!name.trim()}>
            Create Project
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>(loadProjects);
  const [showNew, setShowNew] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  const handleCreate = (name: string, type: ProjectType) => {
    const files = getTemplateFiles(type);
    const project = createProject(name, type, files);
    setProjects((prev) => [project, ...prev]);
    setShowNew(false);
    navigate(`/editor/${project.id}`);
  };

  const handleDelete = (id: string) => {
    setProjects((prev) => deleteProject(prev, id));
  };

  const filtered = projects.filter(
    (p) =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      PROJECT_TYPE_LABELS[p.type].toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="page projects-page">
      <div className="projects-header">
        <h1>Projects</h1>
        <button className="btn-primary" onClick={() => setShowNew(true)}>
          + New Project
        </button>
      </div>

      <input
        type="text"
        className="plugins-search"
        placeholder="Search projects..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {filtered.length === 0 && projects.length === 0 && (
        <div className="projects-empty">
          <p>No projects yet. Create your first project to get started.</p>
        </div>
      )}

      {filtered.length === 0 && projects.length > 0 && (
        <div className="projects-empty">
          <p>No projects match your search.</p>
        </div>
      )}

      <div className="projects-grid">
        {filtered.map((project) => (
          <div key={project.id} className="card project-card">
            <div className="project-card-header">
              <Icon d={PROJECT_TYPE_ICONS[project.type]} />
              <div className="project-card-info">
                <span className="project-name">{project.name}</span>
                <span className="project-type-label">{PROJECT_TYPE_LABELS[project.type]}</span>
              </div>
            </div>

            <div className="project-meta">
              <span>{project.files.length} files</span>
              <span>{project.issues.length > 0 ? `${project.issues.length} issues` : "No issues"}</span>
              {project.remoteUrl && <span className="badge badge-success">Git</span>}
            </div>

            <div className="project-card-footer">
              <span className="project-date">
                {new Date(project.updatedAt).toLocaleDateString()}
              </span>
              <div className="project-card-actions">
                <button
                  className="btn-ghost"
                  onClick={() => navigate(`/editor/${project.id}`)}
                >
                  Open
                </button>
                <button
                  className="btn-ghost btn-danger-ghost"
                  onClick={() => handleDelete(project.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showNew && <NewProjectModal onClose={() => setShowNew(false)} onCreate={handleCreate} />}
    </div>
  );
}
