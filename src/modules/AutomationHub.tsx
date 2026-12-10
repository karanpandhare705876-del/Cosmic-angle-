import { useState } from "react";

type Integration = { id: string; name: string; configured: boolean; reachable: boolean; status: string };
type Props = { projectName: string; files: { name: string; content: string }[] };
const GATEWAY_URL_KEY = "aether-gateway-url-v1";
const GATEWAY_TOKEN_KEY = "aether-gateway-token-session";
const statusText = (item: Integration) => !item.configured ? "Not configured" : item.reachable ? "Connected" : "Configured · offline";

export default function AutomationHub({ projectName, files }: Props) {
  const [gatewayUrl, setGatewayUrl] = useState(() => localStorage.getItem(GATEWAY_URL_KEY) || window.location.origin);
  const [token, setToken] = useState(() => sessionStorage.getItem(GATEWAY_TOKEN_KEY) || "");
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [mode, setMode] = useState("browser");
  const [engine, setEngine] = useState("mobilerun");
  const [executionBackend, setExecutionBackend] = useState("docker");
  const [task, setTask] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [appiumDeviceId, setAppiumDeviceId] = useState("");
  const [appiumSessionId, setAppiumSessionId] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Connect to the AETHER gateway to inspect available automation workers.");
  const [result, setResult] = useState("");

  const base = gatewayUrl.trim().replace(/\/+$/, "");
  function save() {
    if (!/^https?:\/\//i.test(base)) { setStatus("Enter a valid AETHER gateway URL."); return false; }
    localStorage.setItem(GATEWAY_URL_KEY, base);
    if (token.trim()) sessionStorage.setItem(GATEWAY_TOKEN_KEY, token.trim());
    else sessionStorage.removeItem(GATEWAY_TOKEN_KEY);
    return true;
  }
  async function refresh() {
    if (!save() || !token.trim()) { setStatus("Enter the AETHER gateway access token."); return; }
    setBusy(true);
    try {
      const headers = { Authorization: "Bearer " + token.trim() };
      const [workerResponse, openHandsResponse] = await Promise.all([
        fetch(base + "/api/integrations/health", { headers }),
        fetch(base + "/api/openhands/health", { headers })
      ]);
      const workerData = await workerResponse.json();
      const openHandsData = await openHandsResponse.json();
      if (!workerResponse.ok) throw new Error(workerData.error || "Could not inspect integrations.");
      if (!openHandsResponse.ok) throw new Error(openHandsData.error || "Could not inspect OpenHands.");
      const openHands: Integration = {
        id: "openhands",
        name: "OpenHands coding agent",
        configured: Boolean(openHandsData.configured),
        reachable: Boolean(openHandsData.reachable),
        status: String(openHandsData.status || "unknown")
      };
      const all = [...(workerData.integrations || []), openHands];
      setIntegrations(all);
      const ready = all.filter(item => item.reachable).length;
      setStatus(ready + " automation service(s) reachable. Configured but offline services still need deployment/network access.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Integration health check failed."); }
    finally { setBusy(false); }
  }
  async function start() {
    if ((mode !== "appium" && !task.trim()) || (mode === "appium" && !appiumDeviceId.trim()) || busy) return;
    if (!save() || !token.trim()) { setStatus("Connect to the AETHER gateway first."); return; }
    if (!confirmed) { setStatus("Confirm that you authorize this task before it is sent to a remote worker."); return; }
    const route = mode === "openhands" ? "/api/openhands/tasks" : mode === "browser" ? "/api/automation/browser/tasks" : mode === "playwright" ? "/api/automation/playwright/tasks" : mode === "mobile" ? "/api/automation/mobile/tasks" : mode === "appium" ? "/api/automation/appium/sessions" : "/api/automation/execution/tasks";
    if (mode === "playwright" && !/^https?:\/\//i.test(targetUrl.trim())) { setStatus("Enter a valid HTTP(S) URL for the Playwright test."); return; }
    setBusy(true); setResult("");
    try {
      const payload: Record<string, unknown> = mode === "appium" ? { deviceId: appiumDeviceId.trim(), confirmed: true } : { task: task.trim(), project: projectName, confirmed: true };
      if (mode === "playwright") payload.url = targetUrl.trim();
      if (mode === "mobile") { payload.engine = engine; payload.maxSteps = 12; }
      if (mode === "execution") { payload.files = files; payload.backend = executionBackend; }
      const response = await fetch(base + route, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token.trim() }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Task could not be started.");
      setResult(JSON.stringify(data, null, 2));
      if (mode === "appium" && data.sessionId) setAppiumSessionId(data.sessionId);
      setStatus(mode === "appium" ? "Appium session created. The device is attached to the remote test worker." : "Task accepted by the remote adapter. This response is not proof that the task has completed.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Task start failed."); }
    finally { setBusy(false); }
  }
  return <div className="connection-panel">
    <div className="ide-heading"><div><h1>Device & Browser Control</h1><p>AETHER-owned control surface for remote coding agents, browser agents, mobile agents and isolated execution workers.</p></div><span className="pill">REMOTE WORKERS</span></div>
    <section className="connection-panel">
      <h2>Gateway connection</h2>
      <label>AETHER gateway URL<input value={gatewayUrl} onChange={event => setGatewayUrl(event.target.value)} placeholder="https://your-aether-server.example" /></label>
      <label>Gateway access token<input type="password" value={token} onChange={event => setToken(event.target.value)} placeholder="Server access token" autoComplete="off" /></label>
      <div className="record-actions"><button className="secondary-action" onClick={refresh} disabled={busy}>Check integrations</button></div>
      <p className="gateway-status">{status}</p>
    </section>
    <section className="connection-panel">
      <div className="record-top"><h2>Connected capabilities</h2><span className="record-status">{integrations.filter(item => item.reachable).length} online</span></div>
      <div className="verification-summary">{integrations.map(item => <div key={item.id}><strong>{item.reachable ? "●" : "○"}</strong><small>{item.name}<br />{statusText(item)}</small></div>)}</div>
      <p className="verification-disclaimer">These are server-side service health checks. A project being listed here does not mean its runtime is installed or deployed.</p>
    </section>
    <section className="connection-panel">
      <h2>Start a remote task</h2>
      <label>Capability<select value={mode} onChange={event => { setMode(event.target.value); setConfirmed(false); setResult(""); }}>
        <option value="openhands">OpenHands · multi-file AI coding agent</option>
        <option value="browser">Browser Use · natural-language browser agent</option>
        <option value="playwright">Playwright · deterministic browser test</option>
        <option value="mobile">Mobile device · Mobilerun / MobileUse</option>
        <option value="execution">Docker · isolated project execution</option><option value="appium">Appium · approved Android test session</option>
      </select></label>
      {mode === "execution" && <label>Execution sandbox<select value={executionBackend} onChange={event => setExecutionBackend(event.target.value)}><option value="docker">Docker worker (recommended starting point)</option><option value="firecracker">Firecracker microVM worker (requires Linux/KVM)</option><option value="daytona">Daytona managed sandbox (optional)</option></select></label>}
      {mode === "mobile" && <label>Mobile agent<select value={engine} onChange={event => setEngine(event.target.value)}><option value="mobilerun">Mobilerun (Android / iOS)</option><option value="mobile-use">MobileUse (ADB Android)</option></select></label>}
      {mode === "appium" && <label>Approved Android device ID<input value={appiumDeviceId} onChange={event => setAppiumDeviceId(event.target.value)} placeholder="Device serial from APPIUM_ALLOWED_DEVICE_IDS" /></label>}
      {mode === "playwright" && <label>Test target URL<input value={targetUrl} onChange={event => setTargetUrl(event.target.value)} placeholder="https://your-test-site.example" /></label>}
      {mode !== "appium" && <label>Task instructions<textarea rows={4} value={task} onChange={event => setTask(event.target.value)} placeholder={mode === "openhands" ? "Example: Inspect this project, identify the highest-priority bug, implement a minimal fix, run relevant tests and report the changed files. Do not deploy." : mode === "mobile" ? "Example: Open Settings and report the Android version. Do not change settings." : mode === "playwright" ? "Example: Verify the homepage title, navigation and mobile layout." : mode === "execution" ? "Example: Install project dependencies and run the project's test suite in the isolated worker." : "Example: Open the project preview and check the signup flow. Do not submit real forms."} /></label>}
      <label className="confirm-row"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} /> I authorize this remote task and understand it may interact with a browser, device or project workspace.</label>
      <button className="primary-action" onClick={start} disabled={busy || (mode === "appium" ? !appiumDeviceId.trim() : !task.trim())}>{busy ? "Sending task…" : mode === "appium" ? "Create Appium session" : mode === "openhands" ? "Start OpenHands task" : "Start remote task"}</button>
      {result && <pre className="agent-output">{result}</pre>}
      {appiumSessionId && mode === "appium" && <button className="secondary-action" onClick={async () => { if (!save() || !token.trim()) return; setBusy(true); try { const response = await fetch(base + "/api/automation/appium/sessions/" + encodeURIComponent(appiumSessionId), { method: "DELETE", headers: { Authorization: "Bearer " + token.trim() } }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not close session."); setAppiumSessionId(""); setResult(JSON.stringify(data, null, 2)); setStatus("Appium session closed."); } catch (error) { setStatus(error instanceof Error ? error.message : "Could not close session."); } finally { setBusy(false); } }} disabled={busy}>Close Appium session</button>}
      <p className="verification-disclaimer">AETHER sends only the task and, for execution, the current project files (maximum 30 files / 400 KB). OpenHands currently uses its pre-provisioned remote workspace; the current UI does not sync these local files into that workspace. Do not include secrets. Device actions may affect real apps; monitor the device and stop the worker if it behaves unexpectedly.</p>
    </section>
    <section className="connection-panel">
      <h2>Important device and runtime requirements</h2>
      <ul>
        <li>OpenHands runs on a separately deployed remote coding worker; the AETHER UI does not install or host it.</li>
        <li>Browser Use and Playwright run on remote browser workers; no browser engine is bundled into the Android PWA.</li>
        <li>Mobilerun requires a connected Android/iOS device and its Portal/permission setup; MobileUse uses ADB and USB debugging.</li>
        <li>Docker jobs must run in disposable, non-root containers with resource limits and network disabled by default.</li>
        <li>Firecracker is a deeper cloud infrastructure isolation option; Daytona is an optional managed sandbox alternative, not required for the core AETHER experience.</li>
        <li>Appium is a supporting WebDriver service for repeatable device tests; it is not an AI agent.</li>
      </ul>
    </section>
  </div>;
}
