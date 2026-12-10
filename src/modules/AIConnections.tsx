import { useEffect, useRef, useState } from "react";

type Provider = { id: string; label: string; configured: boolean; models: string[] };
type ChatMessage = { role: "you" | "aether"; text: string };
const labels: Record<string, string> = { groq: "AETHER Core (GPT-OSS 20B)", openai: "OpenAI", gemini: "Google Gemini", anthropic: "Anthropic Claude", ollama: "AETHER Open Model Runtime", deepseek: "DeepSeek" };
const URL_KEY = "aether-gateway-url-v1";
const TOKEN_KEY = "aether-gateway-token-session";
const CHAT_KEY = "aether-core-chat-v1";
const MEMORY_KEY = "aether-user-memory-v1";
function loadChat(): ChatMessage[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CHAT_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(-50).filter((item): item is ChatMessage => (item?.role === "you" || item?.role === "aether") && typeof item?.text === "string").map((item) => ({ role: item.role, text: item.text.slice(0, 12000) }));
  } catch { return []; }
}

export default function AIConnections() {
  const [gatewayUrl, setGatewayUrl] = useState(() => localStorage.getItem(URL_KEY) || window.location.origin);
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || "");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [provider, setProvider] = useState("groq");
  const [model, setModel] = useState("openai/gpt-oss-20b");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(loadChat);
  const [memory, setMemory] = useState(() => localStorage.getItem(MEMORY_KEY) || "");
  const [busy, setBusy] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("Gateway not tested yet.");
  const [ollamaModelName, setOllamaModelName] = useState("gpt-oss:20b");
  const [ollamaPulling, setOllamaPulling] = useState(false);
  const [ollamaPullStatus, setOllamaPullStatus] = useState("");

  useEffect(() => {
    try { localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-50))); }
    catch { setStatus("Chat is available, but local conversation history could not be saved."); }
  }, [messages]);

  useEffect(() => {
    try { localStorage.setItem(MEMORY_KEY, memory.slice(0, 4000)); }
    catch { setStatus("Memory could not be saved in this browser."); }
  }, [memory]);

  function clearConversation() {
    setMessages([]);
    try { localStorage.removeItem(CHAT_KEY); } catch { /* Local history may be unavailable. */ }
    setStatus("Conversation cleared from this browser.");
  }

  function exportConversation() {
    const backup = {
      schema: "aether-chat-v1",
      exportedAt: new Date().toISOString(),
      provider,
      model,
      messages
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "aether-chat-backup.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus("Conversation backup exported to this device.");
  }

  async function copyMessage(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Message copied to clipboard.");
    } catch {
      setStatus("Clipboard access was unavailable. Select and copy the message manually.");
    }
  }

  function baseUrl() { return gatewayUrl.trim().replace(/\/+$/, ""); }
  function saveConnection() {
    if (!/^https?:\/\//i.test(baseUrl())) { setStatus("Enter a valid gateway URL beginning with https://"); return; }
    localStorage.setItem(URL_KEY, baseUrl());
    if (token.trim()) sessionStorage.setItem(TOKEN_KEY, token.trim());
    else sessionStorage.removeItem(TOKEN_KEY);
    setStatus("Gateway address saved. Access token remains in this browser session only.");
  }

  async function testConnection() {
    saveConnection();
    if (!token.trim()) { setStatus("Enter the AETHER gateway access token. Provider API keys are configured only on the server."); return; }
    setBusy(true);
    try {
      const response = await fetch(baseUrl() + "/api/providers", { headers: { Authorization: "Bearer " + token.trim() } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gateway connection failed.");
      const list = (data.providers || []) as Provider[];
      setProviders(list);
      const first = list.find((item) => item.id === "groq" && item.configured && item.models.includes("openai/gpt-oss-20b")) || list.find((item) => item.id === "ollama" && item.configured && item.models.includes("gpt-oss:20b")) || list.find((item) => item.id === "deepseek" && item.configured) || list.find((item) => item.configured);
      if (first) { setProvider(first.id); setModel(first.models[0]); }
      setStatus("Connected. " + list.filter((item) => item.configured).length + " AI provider(s) configured on server.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not reach the gateway."); }
    finally { setBusy(false); }
  }

  async function pullOllamaModel() {
    const name = ollamaModelName.trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,127}$/.test(name) || name.includes("..") || name.endsWith("/")) { setOllamaPullStatus("Enter a valid Ollama model name."); return; }
    if (!token.trim()) { setOllamaPullStatus("Connect the AETHER gateway first."); return; }
    if (!window.confirm("Download " + name + " to the configured Ollama server? Model downloads can use several GB of disk space and bandwidth.")) return;
    setOllamaPulling(true);
    setOllamaPullStatus("Connecting to Ollama model registry...");
    try {
      const response = await fetch(baseUrl() + "/api/ollama/pull", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token.trim() }, body: JSON.stringify({ model: name }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || "Ollama model download could not start."); }
      if (!response.body) throw new Error("Streaming downloads are not supported by this browser.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let completed = false;
      const processLine = (line: string) => {
        if (!line.trim()) return;
        const item = JSON.parse(line);
        if (item.error) throw new Error(String(item.error).slice(0, 300));
        const detail = [item.status, item.total && item.completed !== undefined ? Math.round(item.completed / item.total * 100) + "%" : ""].filter(Boolean).join(" · ");
        if (detail) setOllamaPullStatus(name + ": " + detail);
        if (item.status === "success") completed = true;
      };
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || "";
          for (const line of lines) processLine(line);
        }
        buffer += decoder.decode();
        if (buffer.trim()) processLine(buffer);
      } finally { reader.releaseLock(); }
      if (!completed) throw new Error("Download stream ended before Ollama confirmed success.");
      setOllamaPullStatus(name + " downloaded successfully. Refreshing installed models...");
      await testConnection();
      setProvider("ollama");
      setModel(name);
      setOllamaPullStatus(name + " is installed. Select it as your active model.");
    } catch (error) { setOllamaPullStatus(error instanceof Error ? error.message : "Ollama download failed."); }
    finally { setOllamaPulling(false); }
  }
  async function sendMessage() {
    const text = prompt.trim();
    if (!text || busy) return;
    if (!token.trim()) { setStatus("Connect to your AETHER gateway first."); return; }
    setMessages((old) => [...old, { role: "you", text }]);
    setPrompt("");
    setBusy(true);
    const controller = new AbortController();
    activeRequest.current = controller;
    let assistantPlaceholder = "";
    let received = false;
    try {
      const response = await fetch(baseUrl() + "/api/chat", {
        signal: controller.signal,
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token.trim() },
        body: JSON.stringify({ provider, model, message: text, memory: memory.slice(0, 4000), messages: [...messages.slice(-18), { role: "you" as const, text }].map((item) => ({ role: item.role === "you" ? "user" : "assistant", content: item.text })) })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "AI request failed.");
      }
      if (!response.body) throw new Error("This browser does not support streamed responses.");
      assistantPlaceholder = "";
      setMessages((old) => [...old, { role: "aether", text: assistantPlaceholder }]);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const handleEvent = (block: string) => {
        const lines = block.split(/\r?\n/);
        const eventName = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
        const dataLine = lines.find((line) => line.startsWith("data:"))?.slice(5).trim();
        if (!dataLine) return;
        let data: any;
        try { data = JSON.parse(dataLine); } catch { return; }
        if (eventName === "delta" && typeof data.text === "string") {
          received = true;
          setMessages((old) => {
            const next = [...old];
            const last = next[next.length - 1];
            if (last?.role === "aether") next[next.length - 1] = { ...last, text: last.text + data.text };
            return next;
          });
        } else if (eventName === "error") {
          throw new Error(data.error || "AI streaming failed.");
        } else if (eventName === "done") {
          setStatus("AI response received. Verify important information before using it.");
        }
      };
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split(/\r?\n\r?\n/);
          buffer = blocks.pop() || "";
          for (const block of blocks) handleEvent(block);
        }
        buffer += decoder.decode();
        if (buffer.trim()) handleEvent(buffer);
        if (!received) throw new Error("The provider returned an empty streamed response.");
      } finally { reader.releaseLock(); }
    } catch (error) {
      if (assistantPlaceholder && !received) {
        setMessages((old) => old[old.length - 1]?.role === "aether" && old[old.length - 1].text === assistantPlaceholder ? old.slice(0, -1) : old);
      }
      if (error instanceof Error && error.name === "AbortError") {
        setStatus("Request cancelled. The server was asked to stop the provider request.");
      } else {
        const message = error instanceof Error ? error.message : "AI request failed.";
        setMessages((old) => [...old, { role: "aether", text: "Gateway error: " + message }]);
        setStatus(message);
      }
    } finally {
      activeRequest.current = null;
      setBusy(false);
    }
  }

  const selected = providers.find((item) => item.id === provider);
  const models = selected?.models || (provider === "gemini" ? ["gemini-2.0-flash", "gemini-2.5-flash"] : provider === "anthropic" ? ["claude-3-5-haiku-latest", "claude-sonnet-4-20250514"] : provider === "ollama" ? ["gpt-oss:20b", "llama3.2", "qwen2.5-coder:7b"] : provider === "groq" ? ["openai/gpt-oss-20b"] : provider === "deepseek" ? ["deepseek-v4-pro", "deepseek-flash"] : ["gpt-4o-mini", "gpt-4.1-mini"]);

  return <div className="functional-module">
    <div className="module-intro"><div><span className="eyebrow">AETHER CORE INTELLIGENCE</span><h1>AETHER Chat</h1><p>Your main AI assistant. Choose a connected model, continue conversations with context, and keep recent chat history on this device.</p></div><span className="pill">CORE CHAT</span></div>
    <section className="connection-panel">
      <h2>Gateway setup</h2>
      <label>Backend URL<input value={gatewayUrl} onChange={(event) => setGatewayUrl(event.target.value)} placeholder="https://your-aether-service.onrender.com" /></label>
      <label>AETHER access token<input type="password" value={token} onChange={(event) => setToken(event.target.value)} placeholder="Server AETHER_API_TOKEN" autoComplete="off" /></label>
      <div className="record-actions"><button className="secondary-action" onClick={saveConnection}>Save gateway</button><button className="primary-action" onClick={testConnection} disabled={busy}>{busy ? "Connecting..." : "Test connection"}</button></div>
      <p className="gateway-status">{status}</p>
    </section>
    <section className="connection-panel">
      <div className="record-actions"><h2>My AETHER memory</h2><button className="secondary-action" onClick={() => setMemory("")} disabled={!memory}>Clear memory</button></div>
      <p className="deploy-copy">Add facts or preferences you want AETHER to use in future chats. This memory stays in this browser, is sent with chat requests (up to 4,000 characters), and is never automatically inferred or saved by AETHER.</p>
      <label>Saved context<textarea rows={4} maxLength={4000} value={memory} onChange={(event) => setMemory(event.target.value)} placeholder="Example: I prefer concise explanations. My current project is AETHER..." /></label>
      <p className="gateway-status">{memory.length}/4000 characters · Stored locally on this device</p>
    </section>
    <section className="connection-panel provider-panel">
      <div className="record-actions"><h2>Core assistant</h2><div className="record-actions"><button className="secondary-action" onClick={exportConversation} disabled={!messages.length}>Export chat</button><button className="secondary-action" onClick={clearConversation} disabled={!messages.length || busy}>New chat</button></div></div>
      <div className="provider-cards">{["groq","openai","gemini","anthropic","deepseek","ollama"].map((id) => {
        const item = providers.find((entry) => entry.id === id);
        return <article className="provider-card" key={id}><strong>{labels[id]}</strong><span className={item?.configured ? "record-status verified" : "record-status"}>{item?.configured ? (id === "ollama" ? "Ollama server reachable" : "Server key configured") : "Not connected"}</span><small>{item ? (id === "ollama" ? "Installed models discovered from Ollama" : "Provider detected by gateway") : "Test gateway to check server setup"}</small></article>;
      })}</div>
      <div className="chat-controls">
        <label>Provider<select value={provider} onChange={(event) => { setProvider(event.target.value); const found = providers.find((item) => item.id === event.target.value); if (found?.models[0]) setModel(found.models[0]); }}><option value="groq">AETHER Core (GPT-OSS 20B via Groq)</option><option value="openai">OpenAI</option><option value="gemini">Google Gemini</option><option value="anthropic">Anthropic Claude</option><option value="deepseek">DeepSeek V4</option><option value="ollama">Ollama (local/remote server)</option></select></label>
        <label>Model<select value={model} onChange={(event) => setModel(event.target.value)}>{models.map((item) => <option key={item} value={item}>{item === "gpt-oss:20b" || item === "openai/gpt-oss-20b" ? "AETHER Core" : item}</option>)}</select></label>
      </div>
      {provider === "ollama" && <div className="connection-panel">
        <h3>Ollama model manager</h3>
        <p className="deploy-copy">Download a model directly to your configured Ollama server. Check available disk space first; model files can be large.</p>
        <label>Model name<input value={ollamaModelName} onChange={(event) => setOllamaModelName(event.target.value)} placeholder="gpt-oss:20b" /></label>
        <div className="record-actions"><button className="primary-action" onClick={pullOllamaModel} disabled={ollamaPulling || busy}>{ollamaPulling ? "Downloading model..." : "Download model"}</button><button className="secondary-action" onClick={testConnection} disabled={busy || ollamaPulling}>Refresh installed models</button></div>
        <p className="gateway-status">{ollamaPullStatus || "Installed models appear in the Model selector after refreshing the gateway."}</p>
      </div>}
      <div className="gateway-chat">{messages.length ? messages.map((message, index) => <article className={message.role === "you" ? "chat-message user-message" : "chat-message ai-message"} key={index}><small>{message.role === "you" ? "YOU" : "AETHER / AI"}</small><p>{message.text}</p><button type="button" className="secondary-action" onClick={() => copyMessage(message.text)} aria-label="Copy message">Copy</button></article>) : <div className="empty-state">Connect the gateway and configure an AI provider on the backend. Your conversation history is saved locally on this device.</div>}</div>
      <label className="prompt-label">Message<textarea rows={3} value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void sendMessage(); } }} placeholder="Talk to AETHER... (Enter to send · Shift+Enter for a new line)" /></label>
      <div className="record-actions"><button className="primary-action" onClick={sendMessage} disabled={busy || !prompt.trim()}>{busy ? "AETHER is thinking..." : "Send message"}</button>{busy && <button className="secondary-action" onClick={() => activeRequest.current?.abort()}>Cancel request</button>}</div>
    </section>
    <div className="notice-bar"><span className="status-dot" />Never paste provider API keys here. Configure provider keys as server environment secrets. For AETHER Core, set GROQ_API_KEY on the server. For DeepSeek, set DEEPSEEK_API_KEY on the server. For Ollama, set OLLAMA_BASE_URL and OLLAMA_MODELS on the server. The gateway token is held in session storage only; do not share it.</div>
    <section className="connection-panel"><h2>Deploy your private gateway</h2><p className="deploy-copy">A deployment blueprint is included as render.yaml. Create a Render service from this GitHub repository, then set AETHER_API_TOKEN and GROQ_API_KEY to enable the default AETHER Core model. Add the deployed service URL above. This is a single-shared-token MVP, not multi-user production authentication. Chat history is stored only in this browser and is not synced across devices.</p><a href="https://render.com/deploy" target="_blank" rel="noreferrer">Open Render deployment</a></section>
  </div>;
}
