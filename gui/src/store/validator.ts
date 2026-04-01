// ---------------------------------------------------------------------------
// Code validation engine — checks project files for common issues across
// HTML, CSS, JavaScript/TypeScript, and JSON. Modelled after Pulumi's
// preview/check approach: each rule produces issues with severity, location,
// a human-readable message, and an optional auto-fix string.
// ---------------------------------------------------------------------------

import type { Project, ProjectFile, ValidationIssue } from "./projects";

export type { ValidationIssue };

const uid = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

// ---------------------------------------------------------------------------
// Rule type
// ---------------------------------------------------------------------------
interface Rule {
  id: string;
  /** Languages this rule applies to (empty = all). */
  languages: string[];
  /** Run the rule against a single file and return issues. */
  check: (file: ProjectFile) => Omit<ValidationIssue, "id">[];
}

// ---------------------------------------------------------------------------
// HTML rules
// ---------------------------------------------------------------------------
const htmlRules: Rule[] = [
  {
    id: "html/doctype",
    languages: ["html"],
    check: (file) => {
      const lines = file.content.split("\n");
      if (lines.length > 0 && !lines[0].trim().toLowerCase().startsWith("<!doctype")) {
        return [{
          file: file.path, line: 1, column: 1, severity: "error",
          message: "Missing <!DOCTYPE html> declaration at the start of the document.",
          rule: "html/doctype",
          fix: "<!DOCTYPE html>",
        }];
      }
      return [];
    },
  },
  {
    id: "html/charset",
    languages: ["html"],
    check: (file) => {
      if (!file.content.includes('charset')) {
        return [{
          file: file.path, line: 1, column: 1, severity: "warning",
          message: "Missing <meta charset=\"UTF-8\"> — may cause encoding issues.",
          rule: "html/charset",
        }];
      }
      return [];
    },
  },
  {
    id: "html/viewport",
    languages: ["html"],
    check: (file) => {
      if (!file.content.includes("viewport")) {
        return [{
          file: file.path, line: 1, column: 1, severity: "warning",
          message: "Missing viewport meta tag — page may not be responsive on mobile.",
          rule: "html/viewport",
        }];
      }
      return [];
    },
  },
  {
    id: "html/title",
    languages: ["html"],
    check: (file) => {
      if (!/<title>.+<\/title>/i.test(file.content)) {
        return [{
          file: file.path, line: 1, column: 1, severity: "warning",
          message: "Missing or empty <title> tag — important for SEO and accessibility.",
          rule: "html/title",
        }];
      }
      return [];
    },
  },
  {
    id: "html/lang",
    languages: ["html"],
    check: (file) => {
      if (/<html(?:\s|>)/.test(file.content) && !/<html[^>]+lang=/i.test(file.content)) {
        const line = file.content.split("\n").findIndex((l) => /<html/i.test(l)) + 1;
        return [{
          file: file.path, line: line || 1, column: 1, severity: "warning",
          message: "Missing lang attribute on <html> — required for accessibility.",
          rule: "html/lang",
        }];
      }
      return [];
    },
  },
  {
    id: "html/img-alt",
    languages: ["html"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/<img\b/i.test(line) && !/alt\s*=/i.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "Image missing alt attribute — required for accessibility.",
            rule: "html/img-alt",
          });
        }
      });
      return issues;
    },
  },
  {
    id: "html/inline-style",
    languages: ["html"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/style\s*=\s*"/i.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "info",
            message: "Inline styles detected — consider moving to a CSS file for maintainability.",
            rule: "html/inline-style",
          });
        }
      });
      return issues;
    },
  },
];

// ---------------------------------------------------------------------------
// CSS rules
// ---------------------------------------------------------------------------
const cssRules: Rule[] = [
  {
    id: "css/important",
    languages: ["css"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/!important/i.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "Avoid !important — it makes styles hard to override and maintain.",
            rule: "css/important",
          });
        }
      });
      return issues;
    },
  },
  {
    id: "css/universal-selector",
    languages: ["css"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        // Match standalone * selector but not *::before, *= etc.
        if (/^\s*\*\s*\{/.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "info",
            message: "Universal selector (*) can impact performance on large pages.",
            rule: "css/universal-selector",
          });
        }
      });
      return issues;
    },
  },
  {
    id: "css/empty-rule",
    languages: ["css"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      const content = file.content;
      const regex = /\{[\s]*\}/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(content)) !== null) {
        const line = content.slice(0, match.index).split("\n").length;
        issues.push({
          file: file.path, line, column: 1, severity: "warning",
          message: "Empty CSS rule — remove it or add declarations.",
          rule: "css/empty-rule",
        });
      }
      return issues;
    },
  },
  {
    id: "css/zero-units",
    languages: ["css"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/:\s*0(px|em|rem|%|vh|vw)\b/.test(line)) {
          const fixed = line.replace(/:\s*0(px|em|rem|%|vh|vw)\b/g, ": 0");
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "info",
            message: "Unnecessary unit on zero value — 0px is the same as 0.",
            rule: "css/zero-units",
            fix: fixed,
          });
        }
      });
      return issues;
    },
  },
];

// ---------------------------------------------------------------------------
// JavaScript / TypeScript rules
// ---------------------------------------------------------------------------
const jsRules: Rule[] = [
  {
    id: "js/console-log",
    languages: ["javascript", "typescript", "js", "ts"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/console\.(log|debug|info)\s*\(/.test(line) && !/\/\//.test(line.split("console")[0])) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "console.log() found — remove before production deployment.",
            rule: "js/console-log",
          });
        }
      });
      return issues;
    },
  },
  {
    id: "js/var-usage",
    languages: ["javascript", "typescript", "js", "ts"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/\bvar\s+/.test(line)) {
          const fixed = line.replace(/\bvar\s+/, "let ");
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "Use 'let' or 'const' instead of 'var' — var has function scope which causes bugs.",
            rule: "js/var-usage",
            fix: fixed,
          });
        }
      });
      return issues;
    },
  },
  {
    id: "js/eval",
    languages: ["javascript", "typescript", "js", "ts"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/\beval\s*\(/.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "error",
            message: "eval() is a security risk — use safer alternatives.",
            rule: "js/eval",
          });
        }
      });
      return issues;
    },
  },
  {
    id: "js/innerhtml",
    languages: ["javascript", "typescript", "js", "ts"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/\.innerHTML\s*=/.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "innerHTML assignment can cause XSS — sanitize input or use textContent.",
            rule: "js/innerhtml",
          });
        }
      });
      return issues;
    },
  },
  {
    id: "js/strict-equality",
    languages: ["javascript", "typescript", "js", "ts"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        // Match == or != but not === or !==
        if (/[^!=]==[^=]/.test(line) || /[^!]!=[^=]/.test(line)) {
          const fixed = line.replace(/([^!=])={2}([^=])/g, "$1===$2").replace(/([^!])!={1}([^=])/g, "$1!==$2");
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "Use === and !== instead of == and != to avoid type coercion bugs.",
            rule: "js/strict-equality",
            fix: fixed,
          });
        }
      });
      return issues;
    },
  },
  {
    id: "js/no-alert",
    languages: ["javascript", "typescript", "js", "ts"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/\balert\s*\(/.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "alert() blocks the UI thread — use a modal or notification instead.",
            rule: "js/no-alert",
          });
        }
      });
      return issues;
    },
  },
  {
    id: "js/empty-catch",
    languages: ["javascript", "typescript", "js", "ts"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      const content = file.content;
      const regex = /catch\s*\([^)]*\)\s*\{[\s]*\}/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(content)) !== null) {
        const line = content.slice(0, match.index).split("\n").length;
        issues.push({
          file: file.path, line, column: 1, severity: "warning",
          message: "Empty catch block — errors are silently swallowed. Log or handle them.",
          rule: "js/empty-catch",
        });
      }
      return issues;
    },
  },
];

// ---------------------------------------------------------------------------
// JSON rules
// ---------------------------------------------------------------------------
const jsonRules: Rule[] = [
  {
    id: "json/valid",
    languages: ["json"],
    check: (file) => {
      try {
        JSON.parse(file.content);
        return [];
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Invalid JSON";
        return [{
          file: file.path, line: 1, column: 1, severity: "error",
          message: `Invalid JSON: ${msg}`,
          rule: "json/valid",
        }];
      }
    },
  },
];

// ---------------------------------------------------------------------------
// Structure / cross-file rules
// ---------------------------------------------------------------------------
const structureRules: Rule[] = [
  {
    id: "structure/missing-css",
    languages: ["html"],
    check: (file, _files?: ProjectFile[]) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      if (/<link[^>]+href=["']([^"']+\.css)["']/i.test(file.content)) {
        // We can't check cross-file here, but we flag if no stylesheet link exists
      }
      if (!/<link[^>]+stylesheet/i.test(file.content) && !/<style/i.test(file.content)) {
        issues.push({
          file: file.path, line: 1, column: 1, severity: "info",
          message: "No stylesheet linked — consider adding CSS for styling.",
          rule: "structure/missing-css",
        });
      }
      return issues;
    },
  },
];

// ---------------------------------------------------------------------------
// Security rules
// ---------------------------------------------------------------------------
const securityRules: Rule[] = [
  {
    id: "security/http-link",
    languages: ["html"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/(?:src|href)\s*=\s*["']http:\/\//i.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "Insecure HTTP link — use HTTPS for security.",
            rule: "security/http-link",
          });
        }
      });
      return issues;
    },
  },
  {
    id: "security/target-blank",
    languages: ["html"],
    check: (file) => {
      const issues: Omit<ValidationIssue, "id">[] = [];
      file.content.split("\n").forEach((line, i) => {
        if (/target\s*=\s*["']_blank["']/i.test(line) && !/rel\s*=\s*["'][^"']*noopener/i.test(line)) {
          issues.push({
            file: file.path, line: i + 1, column: 1, severity: "warning",
            message: "target=\"_blank\" without rel=\"noopener\" — security risk (reverse tabnabbing).",
            rule: "security/target-blank",
          });
        }
      });
      return issues;
    },
  },
];

// ---------------------------------------------------------------------------
// All rules
// ---------------------------------------------------------------------------
const ALL_RULES: Rule[] = [
  ...htmlRules,
  ...cssRules,
  ...jsRules,
  ...jsonRules,
  ...structureRules,
  ...securityRules,
];

// ---------------------------------------------------------------------------
// Main validation entry point
// ---------------------------------------------------------------------------

/** Run all validation rules against a project and return issues. */
export function validateProject(project: Project): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  for (const file of project.files) {
    const lang = file.language.toLowerCase();
    for (const rule of ALL_RULES) {
      if (rule.languages.length > 0 && !rule.languages.includes(lang)) continue;
      const ruleIssues = rule.check(file);
      for (const issue of ruleIssues) {
        issues.push({ ...issue, id: uid() });
      }
    }
  }

  // Sort: errors first, then warnings, then info.
  const order = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => order[a.severity] - order[b.severity]);

  return issues;
}
