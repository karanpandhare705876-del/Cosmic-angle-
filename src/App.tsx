import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";

type WorkspaceFile = { id: string; name: string; language: string; content: string };
type WorkspaceProject = { id: string; name: string; files: WorkspaceFile[] };
function loadProjects(): WorkspaceProject[] {
  try {
    const saved = localStorage.getItem("aether-projects");
    if (saved) { const parsed = JSON.parse(saved) as WorkspaceProject[]; if (Array.isArray(parsed) && parsed.length && parsed.every((p) => p && typeof p.id === "string" && typeof p.name === "string" && Array.isArray(p.files))) return parsed; }
    const legacy = localStorage.getItem("aether-workspace-files");
    if (legacy) { const files = JSON.parse(legacy) as WorkspaceFile[]; if (Array.isArray(files) && files.length) return [{ id: "project-default", name: "My AETHER project", files }]; }
  } catch { /* Start clean if saved data is invalid. */ }
  return [{ id: "project-default", name: "My AETHER project", files: starterFiles }];
}
const starterFiles: WorkspaceFile[] = [
  { id: "index", name: "index.html", language: "html", content: "<!doctype html>\n<html>\n  <head><title>My AETHER project</title></head>\n  <body>\n    <h1>Hello, AETHER!</h1>\n    <p>Your first project is ready.</p>\n  </body>\n</html>\n" },
  { id: "style", name: "style.css", language: "css", content: "body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n  background: #101827;\n  color: #eaf0ff;\n}\n" },
  { id: "script", name: "script.js", language: "javascript", content: "const message = 'AETHER workspace is ready';\nconsole.log(message);\n" },
  { id: "readme", name: "README.md", language: "markdown", content: "# My first project\n\nCreated inside the AETHER browser workspace.\n" }
];

const sections = [
  { id: "overview", label: "Overview", icon: "◈" },
  { id: "workspace", label: "Browser IDE", icon: "⌘" },
  { id: "agent", label: "AI Coding Agent", icon: "✳" },
  { id: "verification", label: "Code Verification", icon: "✓" },
  { id: "projects", label: "Projects & Files", icon: "▤" },
  { id: "intelligence", label: "Intelligence Modules", icon: "◎" },
  { id: "security", label: "Security Center", icon: "⬡" },
  { id: "deploy", label: "Deployment", icon: "↗" },
  { id: "providers", label: "AI Connections", icon: "⌁" },
  { id: "knowledge", label: "Knowledge Hub", icon: "▧" },
  { id: "improve", label: "Self-Improvement", icon: "⟳" }
] as const;

type SectionId = typeof sections[number]["id"];

export default function App() {
  const [active, setActive] = useState<SectionId>("overview");
  const [projects, setProjects] = useState<WorkspaceProject[]>(loadProjects);
  const [activeProjectId, setActiveProjectId] = useState(() => loadProjects()[0]?.id ?? "project-default");
  const [projectName, setProjectName] = useState("");
  const [files, setFiles] = useState<WorkspaceFile[]>(() => loadProjects()[0]?.files ?? starterFiles);
  const [selectedId, setSelectedId] = useState("index");
  const [draft, setDraft] = useState("");
  const [newName, setNewName] = useState("");
  const [notice, setNotice] = useState("Workspace ready");
  const [checks, setChecks] = useState<string[] | null>(null);
  const [preview, setPreview] = useState(false);
  const current = sections.find((item) => item.id === active)!;
  const selected = files.find((file) => file.id === selectedId) ?? files[0];

  useEffect(() => { setProjects((old) => old.map((p) => p.id === activeProjectId ? { ...p, files } : p)); }, [files, activeProjectId]);
  useEffect(() => {
    try { localStorage.setItem("aether-projects", JSON.stringify(projects)); localStorage.setItem("aether-workspace-files", JSON.stringify(files)); }
    catch { setNotice("Browser storage is full or unavailable. Export a backup to keep your work."); }
  }, [projects, files]);

  useEffect(() => { setDraft(selected?.content ?? ""); setChecks(null); }, [selectedId]);
  const dirty = Boolean(selected && draft !== selected.content);
  const totalLines = useMemo(() => draft.split("\n").length, [draft]);
  const htmlSource = files.find((file) => file.name.toLowerCase() === "index.html")?.content ?? "<main><h1>AETHER preview</h1><p>Create an index.html file to get started.</p></main>";
  const cssSource = files.find((file) => file.name.toLowerCase() === "style.css")?.content ?? "";
  const jsSource = files.find((file) => file.name.toLowerCase() === "script.js")?.content ?? "";
  const previewDocument = useMemo(() => {
    const csp = "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'\">";
    const style = "<style>" + cssSource.replace(/<\/style/gi, "<\\/style") + "</style>";
    const script = jsSource ? "<script>" + jsSource.replace(/<\/script/gi, "<\\/script") + "\n</script>" : "";
    if (/<html[\s>]/i.test(htmlSource)) {
      let page = htmlSource;
      if (/<head[\s>]/i.test(page)) page = page.replace(/<head([^>]*)>/i, "<head$1>" + csp + style);
      else page = csp + style + page;
      if (script) page = page.replace(/<\/body>/i, script + "</body>");
      return page;
    }
    return "<!doctype html><html><head><meta charset=\"utf-8\">" + csp + style + "</head><body>" + htmlSource + script + "</body></html>";
  }, [htmlSource, cssSource, jsSource]);

  function createProject() {
    const name = projectName.trim();
    if (!name) { setNotice("Enter a project name first"); return; }
    if (projects.some((p) => p.name.toLowerCase() === name.toLowerCase())) { setNotice("A project with that name already exists"); return; }
    const id = "project-" + Date.now();
    const next: WorkspaceProject = { id, name, files: starterFiles.map((file) => ({ ...file, id: id + "-" + file.id })) };
    setProjects((old) => [...old, next]); setActiveProjectId(id); setFiles(next.files); setSelectedId(next.files[0].id); setProjectName(""); setDraft(next.files[0].content); setNotice("Created project: " + name); setActive("workspace");
  }
  function switchProject(id: string) {
    const p = projects.find((item) => item.id === id); if (!p) return;
    setActiveProjectId(id); setFiles(p.files); setSelectedId(p.files[0]?.id ?? ""); setDraft(p.files[0]?.content ?? ""); setChecks(null); setNotice("Opened project: " + p.name);
  }
  function deleteProject() {
    if (projects.length < 2) { setNotice("Keep at least one project"); return; }
    const remaining = projects.filter((p) => p.id !== activeProjectId); setProjects(remaining); setActiveProjectId(remaining[0].id); setFiles(remaining[0].files); setSelectedId(remaining[0].files[0]?.id ?? ""); setDraft(remaining[0].files[0]?.content ?? ""); setNotice("Project deleted from this browser");
  }

  function saveFile() {
    if (!selected) return;
    setFiles((old) => old.map((file) => file.id === selected.id ? { ...file, content: draft } : file));
    setNotice(`Saved ${selected.name} on this device`);
    setChecks(null);
  }

  function importProject(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as { files?: WorkspaceFile[] };
        if (!Array.isArray(parsed.files) || parsed.files.length === 0 || parsed.files.some((item) => !item || typeof item.name !== "string" || typeof item.content !== "string" || typeof item.id !== "string")) throw new Error("Invalid project file");
        setFiles(parsed.files);
        setSelectedId(parsed.files[0].id);
        setNotice("Project backup imported successfully");
        setActive("workspace");
      } catch { setNotice("Import failed: choose a valid AETHER project JSON backup"); }
      event.target.value = "";
    };
    reader.readAsText(file);
  }

  function deleteSelectedFile() {
    if (!selected || files.length < 2) { setNotice("Keep at least one project file"); return; }
    const remaining = files.filter((file) => file.id !== selected.id);
    setFiles(remaining);
    setSelectedId(remaining[0].id);
    setNotice("Deleted " + selected.name);
  }

  function exportProject() {
    const blob = new Blob([JSON.stringify({ name: projects.find((p) => p.id === activeProjectId)?.name ?? "AETHER project", version: 1, files }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = (projects.find((p) => p.id === activeProjectId)?.name ?? "aether-project").toLowerCase().replace(/[^a-z0-9-]+/g, "-") + ".json";
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice("Project exported as a JSON backup");
  }

  function createFile() {
    const name = newName.trim();
    if (!name || /[\\/]/.test(name) || files.some((file) => file.name === name)) {
      setNotice("Enter a unique file name without / or \\");
      return;
    }
    const id = `file-${Date.now()}`;
    const extension = name.split(".").pop()?.toLowerCase() ?? "text";
    const language = ({ js: "javascript", ts: "typescript", html: "html", css: "css", md: "markdown", json: "json" } as Record<string, string>)[extension] ?? "text";
    setFiles((old) => [...old, { id, name, language, content: "" }]);
    setSelectedId(id);
    setNewName("");
    setNotice(`Created ${name}`);
    setActive("workspace");
  }

  function downloadFile() {
    if (!selected) return;
    const blob = new Blob([draft], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = selected.name;
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice(`Downloaded ${selected.name}`);
  }

  function runChecks() {
    const stack: string[] = [];
    const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
    let quote = "";
    let escaped = false;
    let error = "";
    for (let i = 0; i < draft.length; i++) {
      const char = draft[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (char === "\\") escaped = true;
        else if (char === quote) quote = "";
        continue;
      }
      if (char === "\"" || char === "'" || char === "`") { quote = char; continue; }
      if (char === "(" || char === "[" || char === "{") stack.push(char);
      else if (pairs[char]) {
        if (stack.pop() !== pairs[char]) { error = `Unexpected closing bracket: ${char}`; break; }
      }
    }
    const findings = error ? [`Issue: ${error}`] : stack.length ? [`Issue: missing closing bracket for ${stack[stack.length - 1]}`] : ["Bracket structure looks balanced."];
    if (quote) findings.push("Review: a string may be missing its closing quote.");
    if (/\beval\s*\(/.test(draft)) findings.push("Security review: eval() detected. Avoid running untrusted code.");
    if (/TODO|FIXME/.test(draft)) findings.push("Reminder: TODO/FIXME marker found.");
    if (!error && !stack.length && !quote && !/\beval\s*\(/.test(draft)) findings.push("No basic text-level issues detected.");
    setChecks(findings);
    setNotice("Basic preflight checks completed — not a compiler or runtime test");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={() => setActive("overview")}>
          <span className="brand-mark">A</span><span><strong>AETHER</strong><small>UNIVERSAL INTELLIGENCE</small></span>
        </a>
        <div className="nav-label">WORKSPACE</div>
        <nav>{sections.map((item) => (
          <button key={item.id} className={active === item.id ? "nav-item active" : "nav-item"} onClick={() => setActive(item.id)}>
            <span className="nav-icon">{item.icon}</span>{item.label}
          </button>
        ))}</nav>
        <div className="sidebar-foot"><span className="status-dot" /> LOCAL WORKSPACE <small>v0.2.0 · MVP</small></div>
      </aside>

      <main className="main">
        <header className="topbar"><span>UNIVERSAL INTELLIGENCE PLATFORM</span><span className="topbar-right">COSMIC ANGLE <i>•</i> DEVELOPMENT</span></header>
        <section className="content">
          <div className="eyebrow">AETHER / {current.label.toUpperCase()}</div>
          {active === "workspace" || active === "projects" ? (
            <div className="ide-shell">
              <div className="ide-heading"><div><h1>{active === "workspace" ? "Browser IDE" : "Projects & Files"}</h1><p>Your first local project workspace. Changes are saved in this browser on this device.</p></div><span className="pill">LOCAL MVP</span></div>
              <div className="ide-toolbar"><span className="workspace-path">⌂ / {projects.find((p) => p.id === activeProjectId)?.name ?? "project"} / {selected?.name ?? "no-file"}</span><span className={dirty ? "dirty-label" : "saved-label"}>{dirty ? "● UNSAVED CHANGES" : "● SAVED"}</span></div>
              <div className="project-manager"><label>PROJECT <select aria-label="Select project" value={activeProjectId} onChange={(event) => switchProject(event.target.value)}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><input aria-label="New project name" value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="New project name" onKeyDown={(event) => event.key === "Enter" && createProject()} /><button className="secondary-action" onClick={createProject}>New project</button><button className="secondary-action" onClick={deleteProject} disabled={projects.length < 2}>Delete project</button><span>{projects.length} projects saved on this device</span></div><div className="ide-layout">
                <aside className="file-panel"><div className="file-panel-title">EXPLORER <span>{files.length} FILES</span></div>
                  {files.map((file) => <button key={file.id} className={file.id === selectedId ? "file-row selected" : "file-row"} onClick={() => setSelectedId(file.id)}><span>▤</span>{file.name}</button>)}
                  <div className="new-file"><input aria-label="New file name" value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="new-file.js" onKeyDown={(event) => event.key === "Enter" && createFile()} /><button onClick={createFile} aria-label="Create file">+</button></div>
                  <button className="reset-link" onClick={() => { setFiles(starterFiles); setSelectedId("index"); setNotice("Starter project restored"); }}>Restore starter files</button>
                </aside>
                <div className="editor-panel"><div className="editor-tab"><span>●</span> {selected?.name ?? "Select a file"} <small>{selected?.language}</small></div>
                  <textarea className="code-editor" aria-label="Code editor" spellCheck={false} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Start writing your code..." />
                  <div className="editor-status"><span>Ln {totalLines}</span><span>{draft.length} characters</span><span>{selected?.language ?? "text"}</span></div>
                  <div className="editor-actions"><button className="primary-action" onClick={saveFile} disabled={!selected || !dirty}>Save changes</button><button className="secondary-action" onClick={downloadFile} disabled={!selected}>Download file</button><button className="secondary-action" onClick={runChecks}>Basic checks</button><button className="secondary-action" onClick={() => { saveFile(); setPreview(true); }}>Run preview</button><button className="secondary-action" onClick={exportProject}>Export project</button><button className="secondary-action" onClick={deleteSelectedFile} disabled={files.length < 2}>Delete file</button><label className="secondary-action import-action">Import backup<input type="file" accept="application/json,.json" onChange={importProject} /></label></div>
                  {preview && <div className="preview-panel"><div className="preview-heading"><strong>LIVE PREVIEW</strong><button className="secondary-action" onClick={() => setPreview(false)}>Close preview</button></div><iframe title="AETHER project preview" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={previewDocument} /></div>}
                  {checks && <div className="check-results"><strong>Preflight report</strong>{checks.map((item, index) => <p key={index}>{item}</p>)}<small>These are basic text checks only. They do not prove the code compiles, runs, or is secure.</small></div>}
                </div>
              </div>
              <div className="notice-bar"><span className="status-dot" />{notice}</div>
            </div>
          ) : active === "overview" ? <>
            <div className="hero"><div><h1>One workspace. Boundless intelligence.</h1><p>A modular foundation for building, learning, creating, and verifying—across devices.</p></div><div className="orb" aria-hidden="true"><div className="orb-core" /></div></div>
            <div className="section-heading"><div><span className="eyebrow">SYSTEM MAP</span><h2>Core environments</h2></div><span className="pill">MVP PHASE</span></div>
            <div className="module-grid">{sections.slice(1).map((item, index) => <button className="module-card" key={item.id} onClick={() => setActive(item.id)}><span className="module-icon">{item.icon}</span><span className="module-number">0{index + 1}</span><strong>{item.label}</strong><small>{item.id === "workspace" || item.id === "projects" ? "Working local MVP" : "Planned capability"}</small><span className="card-arrow">↗</span></button>)}</div>
            <div className="roadmap-panel"><div><span className="eyebrow">FIRST WORKING CAPABILITY</span><h2>Create · Edit · Preview · Export</h2><p>Build a small HTML/CSS/JS project in the browser. Preview runs inside a restricted sandboxed frame; files remain stored locally on this device.</p></div><button className="primary-action" onClick={() => setActive("workspace")}>Open workspace →</button></div>
          </> : active === "deploy" ? (
            <div className="placeholder-panel">
              <span className="placeholder-icon">↗</span>
              <h1>AETHER for Android</h1>
              <span className="pill">ANDROID TEST BUILD</span>
              <p>Download the latest installable AETHER APK for your Android phone. This build packages the current AETHER workspace; cloud accounts, AI agent services, and secure remote execution are still future milestones.</p>
              <a className="primary-action" href="https://github.com/karanpandhare705876-del/Cosmic-angle-/releases/download/android-latest/app-debug.apk">Download latest Android APK ↓</a>
              <p>Install: download the APK, open it from Downloads, allow installation from this source if Android asks, then tap Install.</p>
              <a href="https://github.com/karanpandhare705876-del/Cosmic-angle-/actions/workflows/android-apk.yml">View APK build history on GitHub</a>
              <button className="back-button" onClick={() => setActive("overview")}>← Back to overview</button>
            </div>
          ) : active === "providers" ? (
            <div className="future-page">
              <div className="future-heading"><span className="placeholder-icon">⌁</span><h1>AI Provider Connections</h1><span className="pill">CONNECTOR BACKEND PLANNED</span><p>Connect multiple AI services through one secure gateway. AETHER can route tasks by capability, quality, speed, cost, and your permissions.</p></div>
              <div className="future-grid">{["OpenAI","Google Gemini","Anthropic Claude","OpenAI-compatible APIs","Local models (Ollama)"].map((name) => <article className="future-card" key={name}><strong>{name}</strong><small>Provider adapter planned</small><span>Not connected</span></article>)}</div>
              <div className="future-note"><strong>Secure connection design</strong><p>API keys will be encrypted on the backend, never stored in browser localStorage or inside the APK. Each provider will have permissions, usage limits, model selection, timeout handling, and disconnect controls. Bring-your-own-key support is planned.</p></div>
              <button className="back-button" onClick={() => setActive("overview")}>← Back to overview</button>
            </div>
          ) : active === "knowledge" ? (
            <div className="future-page">
              <div className="future-heading"><span className="placeholder-icon">▧</span><h1>AETHER Knowledge Hub</h1><span className="pill">PLANNED CORE MODULE</span><p>A versioned knowledge base for approved notes, project documentation, verified research, and lessons learned.</p></div>
              <div className="future-grid">{["Personal workspace knowledge","Project code & documentation","Verified external research","Feedback and correction history"].map((name) => <article className="future-card" key={name}><strong>{name}</strong><small>Source-linked records</small><span>Planned</span></article>)}</div>
              <div className="future-note"><strong>Knowledge quality</strong><p>Every item retains its source, date, confidence, owner, version, and review status. Conflicting or outdated information is flagged rather than silently replacing trusted knowledge.</p></div>
              <button className="back-button" onClick={() => setActive("overview")}>← Back to overview</button>
            </div>
          ) : active === "improve" ? (
            <div className="future-page">
              <div className="future-heading"><span className="placeholder-icon">⟳</span><h1>Controlled Self-Improvement</h1><span className="pill">PLANNED CORE MODULE</span><p>AETHER can learn from approved feedback and use connected AIs as reviewers, researchers, and coding assistants—without treating their answers as automatically true.</p></div>
              <div className="improvement-flow"><span>Collect feedback</span><b>→</b><span>Propose improvement</span><b>→</b><span>Test & evaluate</span><b>→</b><span>Human approval</span><b>→</b><span>Versioned release</span></div>
              <div className="future-note"><strong>Safety gates</strong><p>No silent self-modification, automatic publishing, or training on private data without explicit consent. Changes must pass tests, security checks, quality benchmarks, rollback checks, and approval. Connected AI output remains untrusted until independently verified.</p></div>
              <button className="back-button" onClick={() => setActive("overview")}>← Back to overview</button>
            </div>
          ) : (
            <div className="placeholder-panel"><span className="placeholder-icon">{current.icon}</span><h1>{current.label}</h1><span className="pill">PLANNED</span><p>This capability is reserved in the AETHER architecture. It is not implemented yet. We will add it with the required backend, permissions, security controls, and tests.</p><button className="back-button" onClick={() => setActive("overview")}>← Back to overview</button></div>
          )}
          <footer>AETHER © 2026 <span>BUILDING WITH CLARITY · VERIFY BEFORE TRUST</span></footer>
        </section>
      </main>
    </div>
  );
}
