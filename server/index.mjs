import { createServer } from "node:http";
import { readFile, stat, mkdir } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { timingSafeEqual } from "node:crypto";

const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || "0.0.0.0";
const root = resolve(process.cwd(), "dist");
const accessToken = process.env.AETHER_API_TOKEN || "";
const allowedOrigins = (process.env.AETHER_ALLOWED_ORIGINS || "").split(",").map((v) => v.trim()).filter(Boolean);
const rateBuckets = new Map();
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json; charset=utf-8", ".woff2": "font/woff2" };

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(JSON.stringify(body));
}
function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}
function authorized(req) {
  if (!accessToken) return false;
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") && safeEqual(header.slice(7), accessToken);
}
function rateLimit(req) {
  const key = req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const bucket = rateBuckets.get(key) || { start: now, count: 0 };
  if (now - bucket.start > 60_000) { bucket.start = now; bucket.count = 0; }
  bucket.count += 1;
  rateBuckets.set(key, bucket);
  return bucket.count <= 20;
}
function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
  const requestOrigin = `${forwardedProto}://${req.headers.host}`;
  if (origin === requestOrigin) return true;
  if (allowedOrigins.length && !allowedOrigins.includes(origin)) return false;
  if (!allowedOrigins.length) return false;
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  return true;
}
async function readBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 32_000) throw new Error("Request body too large");
  }
  return JSON.parse(raw || "{}");
}
function providerList() {
  return [
    { id: "openai", label: "OpenAI", configured: Boolean(process.env.OPENAI_API_KEY), models: ["gpt-4o-mini", "gpt-4.1-mini"] },
    { id: "gemini", label: "Google Gemini", configured: Boolean(process.env.GEMINI_API_KEY), models: ["gemini-2.0-flash", "gemini-2.5-flash"] },
    { id: "anthropic", label: "Anthropic Claude", configured: Boolean(process.env.ANTHROPIC_API_KEY), models: ["claude-3-5-haiku-latest", "claude-sonnet-4-20250514"] },
    { id: "deepseek", label: "DeepSeek", configured: Boolean(process.env.DEEPSEEK_API_KEY), models: ["deepseek-v4-pro", "deepseek-v4-flash"] },
    { id: "ollama", label: "Ollama", configured: Boolean(process.env.OLLAMA_BASE_URL && process.env.OLLAMA_MODELS), models: (process.env.OLLAMA_MODELS || "").split(",").map((name) => name.trim()).filter(Boolean).slice(0, 30) }
  ];
}
async function askProvider(provider, model, message) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    let response;
    if (provider === "openai") {
      const key = process.env.OPENAI_API_KEY;
      if (!key) throw new Error("OpenAI provider is not configured on the server.");
      response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST", signal: controller.signal,
        headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: [{ role: "user", content: message }], temperature: 0.3 })
      });
    } else if (provider === "anthropic") {
      const key = process.env.ANTHROPIC_API_KEY;
      if (!key) throw new Error("Anthropic provider is not configured on the server.");
      response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", signal: controller.signal,
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
        body: JSON.stringify({ model, max_tokens: 1200, messages: [{ role: "user", content: message }] })
      });
    } else if (provider === "deepseek") {
      const key = process.env.DEEPSEEK_API_KEY;
      if (!key) throw new Error("DeepSeek is not configured. Set DEEPSEEK_API_KEY on the server.");
      response = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST", signal: controller.signal,
        headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: [{ role: "user", content: message }], temperature: 0.3 })
      });
    } else if (provider === "ollama") {
      const baseUrl = process.env.OLLAMA_BASE_URL;
      if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) throw new Error("Ollama is not configured. Set OLLAMA_BASE_URL on the server.");
      response = await fetch(baseUrl.replace(/\/+$/, "") + "/api/chat", {
        method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: [{ role: "user", content: message }], stream: false })
      });
    } else if (provider === "gemini") {
      const key = process.env.GEMINI_API_KEY;
      if (!key) throw new Error("Gemini provider is not configured on the server.");
      response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
        method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: message }] }] })
      });
    } else {
      throw new Error("Unsupported provider.");
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const messageText = typeof data?.error?.message === "string" ? data.error.message.slice(0, 400) : "The AI provider request failed.";
      const error = new Error(messageText);
      error.status = response.status === 429 ? 429 : 502;
      throw error;
    }
    let text = "";
    if (provider === "openai" || provider === "deepseek") text = data?.choices?.[0]?.message?.content || "";
    if (provider === "anthropic") text = Array.isArray(data?.content) ? data.content.filter((part) => part.type === "text").map((part) => part.text).join("\n") : "";
    if (provider === "gemini") text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("\n") || "";\n    if (provider === "ollama") text = data?.message?.content || "";\n    if (!text) throw new Error("The provider returned no text response.");
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

const server = createServer(async (req, res) => {
  try {
    if (!applyCors(req, res)) return json(res, 403, { error: "Origin not allowed." });
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (req.method === "GET" && url.pathname === "/healthz") return json(res, 200, { status: "ok" });
    if (url.pathname.startsWith("/api/")) {
      if (!authorized(req)) return json(res, accessToken ? 401 : 503, { error: accessToken ? "Invalid AETHER gateway token." : "Gateway is not configured. Set AETHER_API_TOKEN on the server." });
      if (!rateLimit(req)) return json(res, 429, { error: "Rate limit reached. Try again in one minute." });
      if (req.method === "GET" && url.pathname === "/api/health") return json(res, 200, { status: "ok", service: "AETHER AI Gateway", providers: providerList().filter((p) => p.configured).length });
      if (req.method === "GET" && url.pathname === "/api/providers") return json(res, 200, { providers: providerList() });
      if (req.method === "GET" && url.pathname === "/api/openhands/health") {
        const base = String(process.env.OPENHANDS_AGENT_SERVER_URL || "").replace(/\/+$/, "");
        const key = process.env.OPENHANDS_SESSION_API_KEY || "";
        if (!base || !key) return json(res, 200, { configured: false, status: "not_configured" });
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8_000);
        try {
          const health = await fetch(base + "/health", { signal: controller.signal, headers: { "X-Session-API-Key": key } });
          return json(res, 200, { configured: true, reachable: health.ok, status: health.ok ? "reachable" : "unavailable" });
        } finally { clearTimeout(timer); }
      }
      if (req.method === "POST" && url.pathname === "/api/openhands/tasks") {
        const base = String(process.env.OPENHANDS_AGENT_SERVER_URL || "").replace(/\/+$/, "");
        const sessionKey = process.env.OPENHANDS_SESSION_API_KEY || "";
        const llmKey = process.env.OPENHANDS_LLM_API_KEY || process.env.DEEPSEEK_API_KEY || "";
        const model = process.env.OPENHANDS_LLM_MODEL || "deepseek/deepseek-v4-pro";
        const llmBase = process.env.OPENHANDS_LLM_BASE_URL || (process.env.DEEPSEEK_API_KEY ? "https://api.deepseek.com" : "");
        if (!base || !sessionKey) return json(res, 503, { error: "OpenHands Agent Server is not configured. Set OPENHANDS_AGENT_SERVER_URL and OPENHANDS_SESSION_API_KEY." });
        if (!llmKey) return json(res, 503, { error: "Set OPENHANDS_LLM_API_KEY or DEEPSEEK_API_KEY on the AETHER server." });
        const body = await readBody(req);
        const project = String(body.project || "default").trim();
        const task = String(body.task || "").trim();
        if (!/^[a-zA-Z0-9_-]{1,64}$/.test(project)) return json(res, 400, { error: "Project ID may contain only letters, numbers, underscores and hyphens." });
        if (!task || task.length > 12_000) return json(res, 400, { error: "Task must contain 1–12,000 characters." });
        const workspaceRoot = resolve(process.env.OPENHANDS_WORKSPACE_ROOT || "/var/lib/aether/workspaces");
        const workspace = resolve(workspaceRoot, project);
        if (!workspace.startsWith(workspaceRoot + "/") && workspace !== workspaceRoot) return json(res, 400, { error: "Invalid workspace path." });
        await mkdir(workspace, { recursive: true });
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15_000);
        try {
          const upstream = await fetch(base + "/api/conversations", {
            method: "POST", signal: controller.signal,
            headers: { "Content-Type": "application/json", "X-Session-API-Key": sessionKey },
            body: JSON.stringify({
              agent: { kind: "Agent", llm: { model, api_key: llmKey, ...(llmBase ? { base_url: llmBase } : {}), temperature: 0.1 }, tools: [{ name: "TerminalTool" }, { name: "FileEditorTool" }, { name: "TaskTrackerTool" }], system_prompt_kwargs: { cli_mode: true } },
              workspace: { kind: "LocalWorkspace", working_dir: workspace },
              initial_message: { role: "user", content: [{ text: task }], run: true },
              max_iterations: 30,
              stuck_detection: true
            })
          });
          const data = await upstream.json().catch(() => ({}));
          if (!upstream.ok) return json(res, upstream.status === 429 ? 429 : 502, { error: "OpenHands could not start the task.", detail: typeof data.detail === "string" ? data.detail.slice(0, 300) : undefined });
          return json(res, 202, { status: "started", agent: "OpenHands", model, project, conversation: data });
        } finally { clearTimeout(timer); }
      }
      if (req.method === "POST" && url.pathname === "/api/chat") {
        const body = await readBody(req);
        const provider = String(body.provider || "");
        const model = String(body.model || "");
        const message = String(body.message || "").trim();
        const selected = providerList().find((item) => item.id === provider);
        if (!selected || !selected.models.includes(model)) return json(res, 400, { error: "Choose a supported provider and model." });
        if (!message || message.length > 12_000) return json(res, 400, { error: "Message must contain 1–12,000 characters." });
        const reply = await askProvider(provider, model, message);
        return json(res, 200, { provider, model, reply });
      }
      return json(res, 404, { error: "API route not found." });
    }

    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { error: "Method not allowed." });
    let requested = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
    requested = normalize(requested).replace(/^([.][.][/\\])+/, "");
    let filePath = resolve(root, "." + requested);
    if (!filePath.startsWith(root)) return json(res, 403, { error: "Forbidden." });
    try { await stat(filePath); } catch { filePath = join(root, "index.html"); }
    const contentType = mime[extname(filePath)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY" });
    if (req.method === "HEAD") return res.end();
    createReadStream(filePath).pipe(res);
  } catch (error) {
    const status = Number(error?.status) || (String(error?.message).includes("too large") ? 413 : 500);
    json(res, status, { error: status === 500 ? "Gateway request failed. Check server logs without exposing secrets." : error.message });
  }
});

server.listen(port, host, () => process.stdout.write(`AETHER server listening on ${host}:${port}\n`));
