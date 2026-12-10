export type VerificationFile = { id: string; name: string; language: string; content: string };
export type Finding = { file: string; severity: "error" | "warning" | "info"; message: string; line?: number };

const lineAt = (source: string, index: number) => source.slice(0, index).split("\n").length;

export function inspectFile(file: VerificationFile): Finding[] {
  const findings: Finding[] = [];
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const source = file.content;
  const add = (severity: Finding["severity"], message: string, index?: number) => {
    findings.push({ file: file.name, severity, message, ...(index === undefined ? {} : { line: lineAt(source, index) }) });
  };

  if (!source.trim()) add("warning", "File is empty.");

  if (["js", "jsx", "ts", "tsx", "css", "json"].includes(ext)) {
    const stack: { char: string; index: number }[] = [];
    const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
    let quote = "";
    let quoteStart = -1;
    let escaped = false;
    let lineComment = false;
    let blockComment = false;
    let blockCommentStart = -1;
    let mismatch = false;

    for (let i = 0; i < source.length; i++) {
      const char = source[i];
      const next = source[i + 1];
      if (lineComment) { if (char === "\n") lineComment = false; continue; }
      if (blockComment) {
        if (char === "*" && next === "/") { blockComment = false; i++; }
        continue;
      }
      if (quote) {
        if (escaped) escaped = false;
        else if (char === "\\") escaped = true;
        else if (char === quote) { quote = ""; quoteStart = -1; }
        continue;
      }
      if (char === "/" && next === "/" && ext !== "json") { lineComment = true; i++; continue; }
      if (char === "/" && next === "*" && ext !== "json") { blockComment = true; blockCommentStart = i; i++; continue; }
      if (char === "\"" || char === "'" || char === "`") { quote = char; quoteStart = i; continue; }
      if (char === "(" || char === "[" || char === "{") stack.push({ char, index: i });
      else if (pairs[char]) {
        const last = stack.pop();
        if (!last || last.char !== pairs[char]) {
          add("error", `Unexpected closing bracket "${char}".`, i);
          mismatch = true;
          break;
        }
      }
    }
    if (!mismatch && stack.length) {
      const unclosed = stack[stack.length - 1];
      add("error", `Missing closing bracket for "${unclosed.char}".`, unclosed.index);
    }
    if (quote) add("warning", "A string may be missing its closing quote.", quoteStart);
    if (blockComment) add("warning", "A block comment may be missing */.", blockCommentStart);
    if (ext === "json") {
      try { JSON.parse(source); }
      catch (error) { add("error", "Invalid JSON: " + (error instanceof Error ? error.message : "parse failed")); }
    }
  }

  if (["js", "jsx", "ts", "tsx"].includes(ext)) {
    const dynamicExecution = /\beval\s*\(|\bnew\s+Function\s*\(/g;
    for (const match of source.matchAll(dynamicExecution)) add("warning", "Dynamic code execution pattern detected (eval / Function). Review before running.", match.index);
    const unfinished = /\bTODO\b|\bFIXME\b/g;
    for (const match of source.matchAll(unfinished)) add("info", "TODO/FIXME marker found; confirm unfinished work is intentional.", match.index);
  }

  if (ext === "html") {
    if (!/<!doctype\s+html/i.test(source)) add("warning", "HTML document is missing a doctype declaration.");
    if (!/<title(?:\s|>)/i.test(source)) add("warning", "No page title element was found.");
    if (!/name=["']viewport["']/i.test(source)) add("info", "No mobile viewport meta tag was found.");

    const imageTags = /<img\b[^>]*>/gi;
    for (const match of source.matchAll(imageTags)) {
      if (!/\balt\s*=/i.test(match[0])) add("warning", "Image element is missing an alt attribute.", match.index);
    }
    const ids = new Map<string, number>();
    for (const match of source.matchAll(/\bid=["']([^"']+)["']/gi)) {
      const id = match[1];
      if (ids.has(id)) add("warning", `Duplicate HTML id "${id}" (first used on line ${lineAt(source, ids.get(id)!)}).`, match.index);
      else ids.set(id, match.index);
    }
    for (const match of source.matchAll(/<a\b[^>]*\btarget=["']_blank["'][^>]*>/gi)) {
      if (!/\brel=["'][^"']*\bnoopener\b/i.test(match[0])) add("warning", 'Link opening in a new tab should include rel="noopener".', match.index);
    }
    for (const match of source.matchAll(/\son[a-z]+\s*=/gi)) add("warning", "Inline event handler found; prefer an explicit script listener.", match.index);
  }

  if (!findings.length) add("info", "No issues found by the available heuristic checks.");
  return findings;
}
