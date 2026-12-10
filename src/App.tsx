import { useState } from "react";

const sections = [
  { id: "overview", label: "Overview", icon: "◈", status: "Active foundation" },
  { id: "workspace", label: "Browser IDE", icon: "⌘", status: "Planned" },
  { id: "agent", label: "AI Coding Agent", icon: "✳", status: "Planned" },
  { id: "verification", label: "Code Verification", icon: "✓", status: "Planned" },
  { id: "projects", label: "Projects & Files", icon: "▤", status: "Planned" },
  { id: "intelligence", label: "Intelligence Modules", icon: "◎", status: "Planned" },
  { id: "security", label: "Security Center", icon: "⬡", status: "Planned" },
  { id: "deploy", label: "Deployment", icon: "↗", status: "Planned" }
] as const;

type SectionId = typeof sections[number]["id"];

export default function App() {
  const [active, setActive] = useState<SectionId>("overview");
  const current = sections.find((item) => item.id === active)!;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setActive("overview")}>
          <span className="brand-mark">A</span><span><strong>AETHER</strong><small>UNIVERSAL INTELLIGENCE</small></span>
        </a>
        <div className="nav-label">WORKSPACE</div>
        <nav>{sections.map((item) => (
          <button key={item.id} className={active === item.id ? "nav-item active" : "nav-item"} onClick={() => setActive(item.id)}>
            <span className="nav-icon">{item.icon}</span>{item.label}
          </button>
        ))}</nav>
        <div className="sidebar-foot"><span className="status-dot" /> FOUNDATION BUILD <small>v0.1.0</small></div>
      </aside>

      <main className="main">
        <header className="topbar"><span>UNIVERSAL INTELLIGENCE PLATFORM</span><span className="topbar-right">COSMIC ANGLE <i>•</i> DEVELOPMENT</span></header>
        <section className="content">
          <div className="eyebrow">AETHER / {current.label.toUpperCase()}</div>
          <div className="hero">
            <div><h1>{active === "overview" ? "One workspace. Boundless intelligence." : current.label}</h1>
              <p>{active === "overview" ? "A modular foundation for building, learning, creating, and verifying—across devices." : "This capability is part of the AETHER roadmap and will be implemented in a dedicated milestone."}</p>
            </div>
            <div className="orb" aria-hidden="true"><div className="orb-core" /></div>
          </div>

          {active === "overview" ? <>
            <div className="section-heading"><div><span className="eyebrow">SYSTEM MAP</span><h2>Core environments</h2></div><span className="pill">FOUNDATION PHASE</span></div>
            <div className="module-grid">
              {sections.slice(1).map((item, index) => <button className="module-card" key={item.id} onClick={() => setActive(item.id)}>
                <span className="module-icon">{item.icon}</span><span className="module-number">0{index + 1}</span>
                <strong>{item.label}</strong><small>{item.status}</small><span className="card-arrow">↗</span>
              </button>)}
            </div>
            <div className="roadmap-panel"><div><span className="eyebrow">BUILD PRINCIPLE</span><h2>Plan → Build → Verify → Improve</h2><p>Static checks and runtime tests will be reported separately. No feature will be marked complete without evidence.</p></div><div className="roadmap-badge">01 <small>FOUNDATION</small></div></div>
          </> : <div className="placeholder-panel"><span className="placeholder-icon">{current.icon}</span><h2>{current.label}</h2><span className="pill">{current.status.toUpperCase()}</span><p>This section is reserved in the architecture. Its implementation will be added with its required backend, permissions, security controls, and tests.</p><button className="back-button" onClick={() => setActive("overview")}>← Back to overview</button></div>}
          <footer> AETHER © 2026 <span>BUILDING WITH CLARITY · VERIFY BEFORE TRUST</span></footer>
        </section>
      </main>
    </div>
  );
}
