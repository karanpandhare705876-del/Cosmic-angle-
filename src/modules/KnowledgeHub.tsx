import { useMemo, useState } from "react";

type KnowledgeItem = {
  id: string;
  title: string;
  content: string;
  source: string;
  category: string;
  createdAt: string;
  status: "unreviewed" | "verified";
};

const STORAGE_KEY = "aether-knowledge-v1";

function loadItems(): KnowledgeItem[] {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    const parsed = value ? JSON.parse(value) as KnowledgeItem[] : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

export default function KnowledgeHub() {
  const [items, setItems] = useState<KnowledgeItem[]>(loadItems);
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [source, setSource] = useState("");
  const [category, setCategory] = useState("General");
  const [notice, setNotice] = useState("Knowledge is stored locally on this device.");

  function persist(next: KnowledgeItem[]) {
    setItems(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setNotice("Knowledge saved on this device."); }
    catch { setNotice("Storage unavailable or full. Export your knowledge backup."); }
  }

  function addItem() {
    if (!title.trim() || !content.trim()) { setNotice("Add a title and knowledge content first."); return; }
    const item: KnowledgeItem = {
      id: `knowledge-${Date.now()}`,
      title: title.trim(),
      content: content.trim(),
      source: source.trim() || "User-provided",
      category,
      createdAt: new Date().toISOString(),
      status: "unreviewed"
    };
    persist([item, ...items]);
    setTitle(""); setContent(""); setSource("");
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ schema: "aether-knowledge-v1", exportedAt: new Date().toISOString(), items }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "aether-knowledge-backup.json"; anchor.click();
    URL.revokeObjectURL(url);
    setNotice("Knowledge backup exported.");
  }

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((item) => !term || [item.title, item.content, item.source, item.category].some((value) => value.toLowerCase().includes(term)));
  }, [items, query]);

  return <div className="functional-module">
    <div className="module-intro"><div><span className="eyebrow">LOCAL KNOWLEDGE STORE</span><h1>Knowledge Hub</h1><p>Save notes, project decisions, research summaries, and lessons learned. Each record keeps its source and review status.</p></div><button className="secondary-action" onClick={exportBackup}>Export backup</button></div>
    <div className="knowledge-layout">
      <section className="module-form">
        <h2>Add knowledge</h2>
        <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. AETHER provider gateway decision" /></label>
        <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option>General</option><option>Project decision</option><option>Research</option><option>Technical note</option><option>Learning</option><option>Feedback</option></select></label>
        <label>Source / reference<input value={source} onChange={(event) => setSource(event.target.value)} placeholder="URL, file, conversation, or User-provided" /></label>
        <label>Knowledge<textarea value={content} onChange={(event) => setContent(event.target.value)} rows={6} placeholder="Write the information you want AETHER to retain..." /></label>
        <button className="primary-action" onClick={addItem}>Save knowledge</button>
      </section>
      <section className="knowledge-list">
        <div className="list-heading"><div><h2>Saved records</h2><small>{items.length} total · device-local</small></div><input aria-label="Search knowledge" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search knowledge..." /></div>
        {visible.length === 0 ? <div className="empty-state">{items.length ? "No matching records." : "No knowledge saved yet. Add your first record."}</div> : visible.map((item) => <article className="knowledge-record" key={item.id}>
          <div className="record-top"><span className="record-category">{item.category}</span><span className={item.status === "verified" ? "record-status verified" : "record-status"}>{item.status}</span></div>
          <h3>{item.title}</h3><p>{item.content}</p><small>Source: {item.source} · {new Date(item.createdAt).toLocaleString()}</small>
          <div className="record-actions"><button className="secondary-action" onClick={() => persist(items.map((entry) => entry.id === item.id ? { ...entry, status: entry.status === "verified" ? "unreviewed" : "verified" } : entry))}>{item.status === "verified" ? "Mark unreviewed" : "Mark verified"}</button><button className="text-danger" onClick={() => persist(items.filter((entry) => entry.id !== item.id))}>Delete</button></div>
        </article>)}
      </section>
    </div>
    <div className="notice-bar"><span className="status-dot" />{notice} This is not cloud-synced and is not automatically sent to external AI providers.</div>
  </div>;
}
