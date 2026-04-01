// ---------------------------------------------------------------------------
// Minimal syntax highlighter — tokenises HTML, CSS, JS/TS, and JSON into
// spans with class names so CSS can colour them. No external dependencies.
// ---------------------------------------------------------------------------

interface Token {
  text: string;
  type: "keyword" | "string" | "comment" | "number" | "tag" | "attr" | "punct" | "plain";
}

const JS_KEYWORDS = new Set([
  "break", "case", "catch", "class", "const", "continue", "debugger", "default",
  "delete", "do", "else", "export", "extends", "finally", "for", "function",
  "if", "import", "in", "instanceof", "let", "new", "of", "return", "super",
  "switch", "this", "throw", "try", "typeof", "var", "void", "while", "with",
  "yield", "async", "await", "from", "true", "false", "null", "undefined",
]);

const CSS_KEYWORDS = new Set([
  "inherit", "initial", "unset", "none", "auto", "block", "inline", "flex",
  "grid", "absolute", "relative", "fixed", "sticky", "solid", "dashed",
  "important", "transparent",
]);

/** Tokenise a single line of source code. */
function tokeniseLine(line: string, lang: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  const push = (text: string, type: Token["type"]) => {
    if (text) tokens.push({ text, type });
  };

  while (i < line.length) {
    const rest = line.slice(i);

    // Comments
    if (rest.startsWith("//") || rest.startsWith("<!--")) {
      push(rest, "comment");
      break;
    }
    if (rest.startsWith("/*")) {
      const end = rest.indexOf("*/", 2);
      if (end !== -1) {
        push(rest.slice(0, end + 2), "comment");
        i += end + 2;
        continue;
      }
      push(rest, "comment");
      break;
    }

    // Strings
    if (rest[0] === '"' || rest[0] === "'" || rest[0] === "`") {
      const quote = rest[0];
      let j = 1;
      while (j < rest.length && rest[j] !== quote) {
        if (rest[j] === "\\") j++;
        j++;
      }
      push(rest.slice(0, j + 1), "string");
      i += j + 1;
      continue;
    }

    // Numbers
    const numMatch = rest.match(/^-?\d+(\.\d+)?/);
    if (numMatch && (i === 0 || /[\s,:(=+\-*/[\]{}<>!&|]/.test(line[i - 1]))) {
      push(numMatch[0], "number");
      i += numMatch[0].length;
      continue;
    }

    // HTML tags
    if (lang === "html" && rest[0] === "<") {
      const tagMatch = rest.match(/^<\/?[\w-]+/);
      if (tagMatch) {
        push(tagMatch[0], "tag");
        i += tagMatch[0].length;
        continue;
      }
    }

    // HTML close >
    if (lang === "html" && (rest[0] === ">" || rest.startsWith("/>"))) {
      const tok = rest.startsWith("/>") ? "/>" : ">";
      push(tok, "tag");
      i += tok.length;
      continue;
    }

    // HTML attributes
    if (lang === "html") {
      const attrMatch = rest.match(/^[\w-]+=?/);
      if (attrMatch && i > 0 && /\s/.test(line[i - 1])) {
        push(attrMatch[0], "attr");
        i += attrMatch[0].length;
        continue;
      }
    }

    // Words / keywords
    const wordMatch = rest.match(/^[a-zA-Z_$][\w$]*/);
    if (wordMatch) {
      const word = wordMatch[0];
      const keywords = lang === "css" ? CSS_KEYWORDS : JS_KEYWORDS;
      push(word, keywords.has(word) ? "keyword" : "plain");
      i += word.length;
      continue;
    }

    // Punctuation
    if (/[{}()[\];:.,=<>+\-*/%!&|?^~@#]/.test(rest[0])) {
      push(rest[0], "punct");
      i++;
      continue;
    }

    // Whitespace / other
    push(rest[0], "plain");
    i++;
  }

  return tokens;
}

/** Convert a full source string into highlighted HTML. */
export function highlightCode(source: string, language: string): string {
  const lang = language.toLowerCase().replace("javascript", "js").replace("typescript", "ts");
  return source
    .split("\n")
    .map((line) => {
      const tokens = tokeniseLine(line, lang);
      return tokens
        .map((t) => {
          const escaped = t.text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
          return t.type === "plain"
            ? escaped
            : `<span class="hl-${t.type}">${escaped}</span>`;
        })
        .join("");
    })
    .join("\n");
}
