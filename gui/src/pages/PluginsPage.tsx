import { useState } from "react";

// ---------------------------------------------------------------------------
// Plugin data — sourced from the repo's plugins/ directory.
// ---------------------------------------------------------------------------
interface Plugin {
  id: string;
  name: string;
  description: string;
  tags: string[];
  installed: boolean;
}

const PLUGINS: Plugin[] = [
  {
    id: "agent-sdk-dev",
    name: "Agent SDK Dev",
    description:
      "A comprehensive plugin for creating and verifying Claude Agent SDK applications in Python and TypeScript.",
    tags: ["sdk", "agents", "development"],
    installed: true,
  },
  {
    id: "claude-opus-4-5-migration",
    name: "Opus 4.5 Migration",
    description:
      "Migrate your code and prompts from Sonnet 4.x and Opus 4.1 to Opus 4.5.",
    tags: ["migration", "models"],
    installed: false,
  },
  {
    id: "code-review",
    name: "Code Review",
    description:
      "Automated code review for pull requests using multiple specialized agents with confidence-based scoring.",
    tags: ["review", "agents", "git"],
    installed: true,
  },
  {
    id: "commit-commands",
    name: "Commit Commands",
    description:
      "Streamline your git workflow with simple commands for committing, pushing, and creating pull requests.",
    tags: ["git", "workflow"],
    installed: true,
  },
  {
    id: "explanatory-output-style",
    name: "Explanatory Output",
    description:
      "Recreates the deprecated Explanatory output style as a SessionStart hook with educational insights.",
    tags: ["output", "hooks"],
    installed: false,
  },
  {
    id: "feature-dev",
    name: "Feature Dev",
    description:
      "A structured workflow for feature development with specialized agents for exploration, architecture, and review.",
    tags: ["workflow", "agents", "development"],
    installed: true,
  },
  {
    id: "frontend-design",
    name: "Frontend Design",
    description:
      "Generates distinctive, production-grade frontend interfaces that avoid generic AI aesthetics.",
    tags: ["frontend", "design", "ui"],
    installed: false,
  },
  {
    id: "hookify",
    name: "Hookify",
    description:
      "Easily create custom hooks to prevent unwanted behaviors by analyzing conversation patterns.",
    tags: ["hooks", "rules", "safety"],
    installed: true,
  },
  {
    id: "learning-output-style",
    name: "Learning Output",
    description:
      "Combines the Learning output style with explanatory functionality as a SessionStart hook.",
    tags: ["output", "hooks", "learning"],
    installed: false,
  },
  {
    id: "plugin-dev",
    name: "Plugin Dev",
    description:
      "A comprehensive toolkit for developing Claude Code plugins with expert guidance on hooks, MCP, and publishing.",
    tags: ["development", "plugins", "toolkit"],
    installed: true,
  },
  {
    id: "pr-review-toolkit",
    name: "PR Review Toolkit",
    description:
      "Specialized agents for thorough PR review: comments, tests, error handling, type design, and simplification.",
    tags: ["review", "agents", "git"],
    installed: false,
  },
  {
    id: "ralph-wiggum",
    name: "Ralph Wiggum",
    description:
      "Implementation of iterative, self-referential AI development loops in Claude Code.",
    tags: ["loops", "agents", "experimental"],
    installed: false,
  },
  {
    id: "security-guidance",
    name: "Security Guidance",
    description:
      "Security reminder hook that warns about potential security issues when editing files.",
    tags: ["security", "hooks", "safety"],
    installed: true,
  },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export function PluginsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "installed" | "available">("all");
  const [plugins, setPlugins] = useState(PLUGINS);

  const filtered = plugins.filter((p) => {
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some((t) => t.includes(search.toLowerCase()));
    const matchesFilter =
      filter === "all" ||
      (filter === "installed" && p.installed) ||
      (filter === "available" && !p.installed);
    return matchesSearch && matchesFilter;
  });

  const toggleInstall = (id: string) => {
    setPlugins((prev) =>
      prev.map((p) => (p.id === id ? { ...p, installed: !p.installed } : p)),
    );
  };

  return (
    <div className="page plugins-page">
      <h1>Plugins</h1>

      {/* ---- Toolbar ---- */}
      <div className="plugins-toolbar">
        <input
          type="text"
          className="plugins-search"
          placeholder="Search plugins..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="plugins-filters">
          {(["all", "installed", "available"] as const).map((f) => (
            <button
              key={f}
              className={`btn-ghost${filter === f ? " active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* ---- Grid ---- */}
      <div className="plugins-grid">
        {filtered.map((plugin) => (
          <div key={plugin.id} className="card plugin-card">
            <div className="plugin-card-header">
              <span className="plugin-name">{plugin.name}</span>
              {plugin.installed && <span className="badge badge-success">Installed</span>}
            </div>
            <p className="plugin-desc">{plugin.description}</p>
            <div className="plugin-card-footer">
              <div className="plugin-tags">
                {plugin.tags.map((t) => (
                  <span key={t} className="badge badge-accent">{t}</span>
                ))}
              </div>
              <button
                className={plugin.installed ? "btn-ghost" : "btn-primary"}
                onClick={() => toggleInstall(plugin.id)}
              >
                {plugin.installed ? "Remove" : "Install"}
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <p className="plugins-empty">No plugins match your search.</p>
        )}
      </div>
    </div>
  );
}
