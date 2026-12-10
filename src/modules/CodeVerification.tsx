import { useMemo, useState } from "react";

type VerificationFile = { id: string; name: string; language: string; content: string };
type Finding = { file: string; severity: "error" | "warning" | "info"; message: string };
type Props = { files: VerificationFile[]; projectName: string; onOpenWorkspace: () => void };

function inspectFile(file: VerificationFile): Finding[] {
  const findings: Finding[] = [];
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const source = file.content;
  if (!source.trim()) findings.push({ file: file.name, severity: "warning", message: "File is empty." });

  if (["js", "jsx", "ts", "tsx", "css", "json"].includes(ext)) {
    const stack: { char: string; index: number }[] = [];
    const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
    let quote = "";
    let escaped = false;
    let lineComment = false;
    let blockComment = false;
    let mismatch = false;
    for (let i = 0; i < source.length; i++) {
      const char = source[i];
      const next = source[i + 1];
      if (lineComment) { if (char === "\n") lineComment = false; continue; }
      if (blockComment) { if (char === "*" && next === "/") { blockComment = false; i++; } continue; }
      if (quote) {
        if (escaped) escaped = false;
        else if (char === "\\") escaped = true;
        else if (char === quote) quote = "";
        continue;
      }
      if (char === "/" && next === "/" && ext !== "json") { lineComment = true; i++; continue; }
      if (char === "/" && next === "*" && ext !== "json") { blockComment = true; i++; continue; }
      if (char === "\"" || char === "'" || char === "`") { quote = char; continue; }
      if (char === "(" || char === "[" || char === "{") stack.push({ char, index: i });
      else if (pairs[char]) {
        const last = stack.pop();
        if (!last || last.char !== pairs[char]) { findings.push({ file: file.name, severity: "error", message: `Unexpected closing bracket "${char}" near character ${i + 1}.` }); mismatch = true; break; }
      }
    }
    if (!mismatch && stack.length) findings.push({ file: file.name, severity: "error", message: `Missing closing bracket for "${stack[stack.length - 1].char}".` });
    if (quote) findings.push({ file: file.name, severity: "warning", message: "A string may be missing its closing quote." });
    if (blockComment) findings.push({ file: file.name, severity: "warning", message: "A block comment may be missing */." });
    if (ext === "json") {
      try { JSON.parse(source); } catch (error) { findings.push({ file: file.name, severity: "error", message: "Invalid JSON: " + (error instanceof Error ? error.message : "parse failed") }); }
    }
  }

  if (["js", "jsx", "ts", "tsx"].includes(ext)) {
    if (/\beval\s*\(/.test(source) || /\bnew\s+Function\s*\(/.test(source)) findings.push({ file: file.name, severity: "warning", message: "Dynamic code execution pattern detected (eval / Function). Review before running." });
    if (/\bTODO\b|\bFIXME\b/.test(source)) findings.push({ file: file.name, severity: "info", message: "TODO/FIXME marker found; confirm unfinished work is intentional." });
  }

  if (ext === "html") {
    if (!/<!doctype\s+html/i.test(source)) findings.push({ file: file.name, severity: "warning", message: "HTML document is missing a doctype declaration." });
    if (!/<title(?:\s|>)/i.test(source)) findings.push({ file: file.name, severity: "warning", message: "No page title element was found." });
    if (!/name=["']viewport["']/i.test(source)) findings.push({ file: file.name, severity: "info", message: "No mobile viewport meta tag was found." });
  }

  if (!findings.length) findings.push({ file: file.name, severity: "info", message: "No issues found by the available heuristic checks." });
  return findings;
}

export default function CodeVerification({ files, projectName, onOpenWorkspace }: Props) {
  const [report, setReport] = useState<Finding[] | null>(null);
  const [scannedAt, setScannedAt] = useState("");
  const findings = useMemo(() => report ?? [], [report]);
  const errors = findings.filter((item) => item.severity === "error").length;
  const warnings = findings.filter((item) => item.severity === "warning").length;

  function scanProject() {
    setReport(files.flatMap(inspectFile));
    setScannedAt(new Date().toLocaleString());
  }

  function exportReport() {
    if (!report) return;
    const body = [`AETHER PRE-EXECUTION CHECK REPORT`, `Project: ${projectName}`, `Scanned: ${scannedAt}`, "", ...report.map((item) => `[${item.severity.toUpperCase()}] ${item.file}: ${item.message}`), "", "Important: heuristic static checks only. This report is not a compiler result, runtime test, or security certification."].join("\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "aether-verification-report.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return <div className="functional-module">
    <div className="module-intro"><div><span className="eyebrow">PRE-EXECUTION RELIABILITY</span><h1>Code Verification</h1><p>Run a quick project-wide preflight before previewing or exporting code. Checks cover common syntax patterns, JSON parsing, risky dynamic execution, and basic HTML structure.</p></div><button className="secondary-action" onClick={onOpenWorkspace}>Open Browser IDE</button></div>
    <div className="verification-panel">
      <div className="verification-project"><span>ACTIVE PROJECT</span><strong>{projectName}</strong><small>{files.length} files · saved browser workspace</small></div>
      <div className="verification-actions"><button className="primary-action" onClick={scanProject} disabled={!files.length}>Run project checks</button><button className="secondary-action" onClick={exportReport} disabled={!report}>Export report</button></div>
    </div>
    {report ? <section className="verification-results">
      <div className="verification-summary"><div><strong>{errors}</strong><small>Errors</small></div><div><strong>{warnings}</strong><small>Warnings</small></div><div><strong>{findings.length - errors - warnings}</strong><small>Notes</small></div><span>Scanned {scannedAt}</span></div>
      {findings.map((item, index) => <article className="verification-finding" key={item.file + index}><span className={`finding-severity ${item.severity}`}>{item.severity}</span><div><strong>{item.file}</strong><p>{item.message}</p></div></article>)}
    </section> : <div className="empty-state">No report yet. Run project checks to inspect every file in the active project.</div>}
    <section className="verification-panel">
      <div className="verification-project"><span>FUTURE EXPANSION · PLANNED</span><strong>Verification Intelligence Roadmap</strong><small>These capabilities are reserved in the architecture; they are not active checks yet.</small></div>
      <div className="verification-future-grid">
        <article><strong>1. Deeper code analysis</strong><p>Real language parsers, compiler diagnostics, TypeScript checks, lint rules, dead-code detection, complexity and maintainability analysis.</p></article>
        <article><strong>2. Security intelligence</strong><p>Secret and credential scanning, SAST, dependency CVE and license checks, unsafe API detection, threat-model rules, and configuration/container/IaC scanning.</p></article>
        <article><strong>3. Test intelligence</strong><p>AI-assisted unit and integration test generation, regression suites, end-to-end browser tests, coverage reports, mutation testing, property-based tests, and fuzz testing.</p></article>
        <article><strong>4. Isolated runtime lab</strong><p>Per-project containers or microVMs, resource quotas, filesystem isolation, network allowlists, timeouts, disposable environments, and reproducible test runs.</p></article>
        <article><strong>5. AI repair and review</strong><p>Root-cause analysis, minimal multi-file patches, diff previews, independent reviewer agents, test-after-fix loops, regression comparison, and one-click undo.</p></article>
        <article><strong>6. Release assurance</strong><p>CI quality gates, build matrices across web/PWA/Android/desktop, SBOM and artifact provenance, signed releases, staged rollout checks, monitoring, and rollback readiness.</p></article>
        <article><strong>7. Adaptive quality profiles</strong><p>Beginner, standard, strict, production, and custom policies; project-specific baselines; risk-based prioritization; privacy-aware audit history.</p></article>
        <article><strong>8. Controlled self-improvement</strong><p>Learn from approved fixes and test outcomes, benchmark proposed checker improvements, version rule packs, require owner approval, and preserve rollback baselines.</p></article>
      </div>
      <p className="verification-disclaimer"><strong>Execution boundary:</strong> static analysis, compiler/build checks, and runtime tests will be reported as separate evidence levels. A clean static scan will never be presented as proof that an application ran correctly or is secure.</p>
    </section>
    <div className="verification-disclaimer"><strong>Verification boundary</strong><p>These are fast heuristic checks, not a full TypeScript/JavaScript compiler, dependency audit, isolated runtime test, or proof that code is safe. A clean report means only that these checks did not detect a listed issue.</p></div>
  </div>;
}
