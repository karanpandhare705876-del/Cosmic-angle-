import { useMemo, useState } from "react";

type Proposal = {
  id: string;
  title: string;
  problem: string;
  suggestion: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected";
};

const STORAGE_KEY = "aether-improvement-proposals-v1";

function loadProposals(): Proposal[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    const parsed = value ? JSON.parse(value) as Proposal[] : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

export default function SelfImprovement() {
  const [proposals, setProposals] = useState<Proposal[]>(loadProposals);
  const [title, setTitle] = useState("");
  const [problem, setProblem] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("Suggestions are drafts. Approval does not automatically change application code.");

  function persist(next: Proposal[]) {
    setProposals(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setNotice("Improvement proposal saved."); }
    catch { setNotice("Storage unavailable or full."); }
  }

  function createProposal() {
    if (!title.trim() || !suggestion.trim()) { setNotice("Add a title and proposed improvement."); return; }
    persist([{ id: `proposal-${Date.now()}`, title: title.trim(), problem: problem.trim(), suggestion: suggestion.trim(), createdAt: new Date().toISOString(), status: "pending" }, ...proposals]);
    setTitle(""); setProblem(""); setSuggestion("");
  }

  const visible = useMemo(() => filter === "all" ? proposals : proposals.filter((item) => item.status === filter), [proposals, filter]);

  return <div className="functional-module">
    <div className="module-intro"><div><span className="eyebrow">HUMAN-APPROVED CHANGE PIPELINE</span><h1>Controlled Self-Improvement</h1><p>Capture ideas and proposed upgrades, review them, and track decisions. This first version manages proposals locally; it does not rewrite code or train models.</p></div></div>
    <div className="knowledge-layout">
      <section className="module-form">
        <h2>New improvement proposal</h2>
        <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What should improve?" /></label>
        <label>Current problem<input value={problem} onChange={(event) => setProblem(event.target.value)} placeholder="What is not working well?" /></label>
        <label>Proposed change<textarea value={suggestion} onChange={(event) => setSuggestion(event.target.value)} rows={6} placeholder="Describe the improvement and expected benefit..." /></label>
        <button className="primary-action" onClick={createProposal}>Create proposal</button>
      </section>
      <section className="knowledge-list">
        <div className="list-heading"><div><h2>Review queue</h2><small>{proposals.length} proposals · {proposals.filter((p) => p.status === "pending").length} awaiting review</small></div><select aria-label="Filter proposals" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All proposals</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></div>
        {visible.length === 0 ? <div className="empty-state">No proposals in this view. Create one to start a review record.</div> : visible.map((item) => <article className="knowledge-record" key={item.id}>
          <div className="record-top"><span className="record-category">IMPROVEMENT</span><span className={`record-status ${item.status}`}>{item.status}</span></div>
          <h3>{item.title}</h3>{item.problem && <p><strong>Problem:</strong> {item.problem}</p>}<p><strong>Proposal:</strong> {item.suggestion}</p><small>Created {new Date(item.createdAt).toLocaleString()}</small>
          {item.status === "pending" ? <div className="record-actions"><button className="secondary-action" onClick={() => persist(proposals.map((p) => p.id === item.id ? { ...p, status: "approved" } : p))}>Approve proposal</button><button className="text-danger" onClick={() => persist(proposals.map((p) => p.id === item.id ? { ...p, status: "rejected" } : p))}>Reject</button></div> : <div className="record-actions"><button className="secondary-action" onClick={() => persist(proposals.map((p) => p.id === item.id ? { ...p, status: "pending" } : p))}>Reopen review</button></div>}
        </article>)}
      </section>
    </div>
    <div className="notice-bar"><span className="status-dot" />{notice} Approved means accepted as an idea—not applied to code. Code changes still require tests, review, and a separate release.</div>
  </div>;
}
