import { useState, useEffect, useCallback } from "react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Settings {
  /** Anthropic API key — stored locally only. */
  apiKey: string;
  /** Default model to use. */
  model: string;
  /** Enable offline / PWA caching. */
  offlineMode: boolean;
  /** Theme preference. */
  theme: "dark" | "light" | "system";
  /** Font size for the chat / terminal area. */
  fontSize: number;
  /** Show timestamps in chat bubbles. */
  showTimestamps: boolean;
  /** Auto-scroll to newest message. */
  autoScroll: boolean;
  /** Working directory path (used when connecting to local CLI). */
  workingDirectory: string;
}

const DEFAULTS: Settings = {
  apiKey: "",
  model: "claude-sonnet-4-20250514",
  offlineMode: true,
  theme: "dark",
  fontSize: 14,
  showTimestamps: true,
  autoScroll: true,
  workingDirectory: "",
};

const STORAGE_KEY = "cc-settings";

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
}

function saveSettings(s: Settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* quota exceeded */
  }
}

// ---------------------------------------------------------------------------
// Reusable sub-components
// ---------------------------------------------------------------------------
function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={`toggle${on ? " on" : ""}`}
      onClick={onToggle}
      aria-pressed={on}
    />
  );
}

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="setting-row">
      <div className="setting-info">
        <span className="setting-label">{label}</span>
        {description && <span className="setting-desc">{description}</span>}
      </div>
      <div className="setting-control">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export function SettingsPage() {
  const online = useOnlineStatus();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [saved, setSaved] = useState(false);

  // Persist on every change.
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const update = useCallback(
    <K extends keyof Settings>(key: K, value: Settings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
      setSaved(false);
    },
    [],
  );

  const handleSave = () => {
    saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setSettings(DEFAULTS);
    setSaved(false);
  };

  return (
    <div className="page settings-page">
      <div className="settings-header">
        <h1>Settings</h1>
        <span className={`badge ${online ? "badge-success" : "badge-warning"}`}>
          {online ? "Online" : "Offline"}
        </span>
      </div>

      {/* ---- Connection ---- */}
      <section className="settings-section">
        <h2 className="settings-section-title">Connection</h2>
        <div className="card settings-card">
          <SettingRow
            label="API Key"
            description="Your Anthropic API key. Stored locally in the browser only."
          >
            <input
              type="text"
              className="setting-input"
              placeholder="sk-ant-..."
              value={settings.apiKey}
              onChange={(e) => update("apiKey", e.target.value)}
            />
          </SettingRow>

          <SettingRow
            label="Model"
            description="Default model for new conversations."
          >
            <select
              className="setting-select"
              value={settings.model}
              onChange={(e) => update("model", e.target.value)}
            >
              <option value="claude-sonnet-4-20250514">Claude Sonnet 4</option>
              <option value="claude-opus-4-20250514">Claude Opus 4</option>
              <option value="claude-haiku-35-20250401">Claude Haiku 3.5</option>
            </select>
          </SettingRow>

          <SettingRow
            label="Working Directory"
            description="Path to your project when connecting to the local Claude Code CLI."
          >
            <input
              type="text"
              className="setting-input"
              placeholder="/home/user/my-project"
              value={settings.workingDirectory}
              onChange={(e) => update("workingDirectory", e.target.value)}
            />
          </SettingRow>
        </div>
      </section>

      {/* ---- Appearance ---- */}
      <section className="settings-section">
        <h2 className="settings-section-title">Appearance</h2>
        <div className="card settings-card">
          <SettingRow label="Theme">
            <select
              className="setting-select"
              value={settings.theme}
              onChange={(e) =>
                update("theme", e.target.value as Settings["theme"])
              }
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="system">System</option>
            </select>
          </SettingRow>

          <SettingRow
            label="Font Size"
            description="Chat and terminal font size in pixels."
          >
            <div className="setting-stepper">
              <button
                className="btn-ghost"
                onClick={() => update("fontSize", Math.max(10, settings.fontSize - 1))}
              >
                &minus;
              </button>
              <span className="stepper-value">{settings.fontSize}px</span>
              <button
                className="btn-ghost"
                onClick={() => update("fontSize", Math.min(24, settings.fontSize + 1))}
              >
                +
              </button>
            </div>
          </SettingRow>

          <SettingRow label="Show Timestamps" description="Display time next to each message.">
            <Toggle
              on={settings.showTimestamps}
              onToggle={() => update("showTimestamps", !settings.showTimestamps)}
            />
          </SettingRow>

          <SettingRow label="Auto-scroll" description="Scroll to newest message automatically.">
            <Toggle
              on={settings.autoScroll}
              onToggle={() => update("autoScroll", !settings.autoScroll)}
            />
          </SettingRow>
        </div>
      </section>

      {/* ---- Offline ---- */}
      <section className="settings-section">
        <h2 className="settings-section-title">Offline &amp; Storage</h2>
        <div className="card settings-card">
          <SettingRow
            label="Offline Mode"
            description="Cache the app for use without an internet connection (PWA)."
          >
            <Toggle
              on={settings.offlineMode}
              onToggle={() => update("offlineMode", !settings.offlineMode)}
            />
          </SettingRow>

          <SettingRow
            label="Clear Chat History"
            description="Remove all saved messages from local storage."
          >
            <button
              className="btn-ghost btn-danger-ghost"
              onClick={() => {
                localStorage.removeItem("cc-chat-history");
              }}
            >
              Clear
            </button>
          </SettingRow>

          <SettingRow
            label="Reset All Settings"
            description="Restore every setting to its default value."
          >
            <button className="btn-ghost btn-danger-ghost" onClick={handleReset}>
              Reset
            </button>
          </SettingRow>
        </div>
      </section>

      {/* ---- Actions ---- */}
      <div className="settings-actions">
        <button className="btn-primary" onClick={handleSave}>
          {saved ? "Saved!" : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
