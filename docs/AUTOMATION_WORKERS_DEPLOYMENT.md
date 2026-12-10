# AETHER Remote Automation & Execution Workers

**Status:** AETHER gateway adapters and the mobile control UI are committed. The upstream worker processes and device infrastructure are not deployed or runtime-verified.

## Architecture

The Android PWA is a thin control client. It calls the authenticated AETHER gateway. The gateway calls separately deployed workers using server-held bearer tokens. Never expose worker tokens, ADB, Docker sockets, Appium or model API keys to the browser.

## Gateway environment variables

Each worker requires both a base URL and a long random bearer token:

| Capability | URL variable | Token variable | Health | Task endpoint |
|---|---|---|---|---|
| Browser Use bridge | `BROWSER_USE_ADAPTER_URL` | `BROWSER_USE_ADAPTER_TOKEN` | `GET /healthz` | `POST /v1/tasks` |
| Playwright worker | `PLAYWRIGHT_WORKER_URL` | `PLAYWRIGHT_WORKER_TOKEN` | `GET /healthz` | `POST /v1/tasks` |
| Mobilerun bridge | `MOBILERUN_ADAPTER_URL` | `MOBILERUN_ADAPTER_TOKEN` | `GET /healthz` | `POST /v1/tasks` |
| MobileUse bridge | `MOBILE_USE_ADAPTER_URL` | `MOBILE_USE_ADAPTER_TOKEN` | `GET /healthz` | `POST /v1/tasks` |
| Docker execution worker | `AETHER_DOCKER_WORKER_URL` | `AETHER_DOCKER_WORKER_TOKEN` | `GET /healthz` | `POST /v1/jobs` |
| Optional Daytona bridge | `DAYTONA_BRIDGE_URL` | `DAYTONA_BRIDGE_TOKEN` | `GET /healthz` | `POST /v1/jobs` |
| Optional Firecracker bridge | `FIRECRACKER_WORKER_URL` | `FIRECRACKER_WORKER_TOKEN` | `GET /healthz` | `POST /v1/jobs` |
| Appium server | `APPIUM_SERVER_URL` | `APPIUM_SERVER_TOKEN` | `GET /status` | W3C WebDriver `POST /session` |

Use private network addresses and TLS where possible. Do not set these URLs from browser input. The gateway accepts only HTTP(S) base URLs from server environment variables and never forwards arbitrary client-supplied URLs.

## AETHER routes

- `GET /api/integrations/health` — checks configured worker services.
- `POST /api/automation/browser/tasks` — dispatches a bounded natural-language browser task.
- `POST /api/automation/playwright/tasks` — dispatches a test task with a target URL.
- `POST /api/automation/mobile/tasks` — dispatches to Mobilerun or MobileUse after explicit user confirmation.
- `POST /api/automation/execution/tasks` — sends bounded project files and a task to the selected Docker, Firecracker or Daytona worker bridge.
- `POST /api/automation/appium/sessions` and `DELETE /api/automation/appium/sessions/:id` — create/close an Android session for an allowlisted device only.

All task routes require the AETHER gateway token and explicit confirmation. The Docker payload is capped at 30 files and 400 KB total. The gateway suggests non-root execution, read-only root filesystem, no host mounts, resource limits, a time limit and network disabled by default; the worker must enforce these controls independently.

## Worker contract

A task worker must implement:
- `GET /healthz` with a small JSON health response.
- `POST /v1/tasks` or `POST /v1/jobs` with bearer-token authentication.
- A bounded task payload, project identifier and constraints.
- A response containing an accepted job/task identifier and status. A 202 response means accepted, not completed.
- Independent task status, cancellation, logs, artifacts and evidence APIs in a future iteration; AETHER's current hub does not yet poll or cancel jobs.

Workers must not trust natural-language prompts as security policy. Enforce their own allowlists, action approvals, tenant/workspace isolation, audit logs and timeouts.

## Upstream worker implementation guidance

### Browser Use
Deploy a separate Python worker using the upstream Browser Use library/CLI or a reviewed MCP bridge. Use isolated browser profiles and disposable sessions. Keep Browser Use Cloud optional; its hosted service may involve usage charges and provider data processing. Do not put browser cookies or account credentials into task prompts.

### Playwright
Deploy a separate worker with pinned Playwright and browser binaries. Run tests in disposable browser contexts and isolated containers. Restrict navigation to configured test origins; block localhost, private networks and cloud metadata endpoints unless a test environment explicitly requires them. Save traces/screenshots as worker artifacts. Do not install browser binaries into the Android PWA or public gateway container.

### Mobilerun
Deploy the upstream Mobilerun Python runtime on a trusted device worker. For physical Android devices, set up ADB and the Mobilerun Portal/accessibility service with user permission; iOS requires its supported Portal/bridge setup. Use a dedicated test device or cloud device for autonomous tasks. Require human confirmation for messages, payments, deletion, app installs and account/security changes.

### MobileUse
Deploy its Python runtime on a separate ADB-connected Android worker. It requires host-side ADB/platform tools and device USB debugging; the phone client itself does not run the agent. Keep it as a benchmarked alternative to Mobilerun rather than running two agents against one device simultaneously.

### Appium
Use the W3C WebDriver server and a compatible Android driver (for example, UiAutomator2). Set `APPIUM_ALLOWED_DEVICE_IDS` to a comma-separated list of explicitly approved device serials. AETHER's session route fixes the platform and automation driver and does not accept arbitrary capabilities or app-install paths. Appium is deterministic test automation, not an autonomous reasoning agent.

### Docker execution
For the Docker backend, the worker must run each job in a disposable container: non-root UID, read-only root filesystem, dropped Linux capabilities, seccomp/AppArmor profile, CPU/memory/PID/disk/time quotas, no Docker socket, no host mounts, bounded output, and network disabled by default. If dependency downloads are required, use a controlled egress proxy and explicit domain allowlist. Never run user code inside the AETHER public API process.

### Firecracker and Daytona
The Firecracker bridge must provision a compatible Linux/KVM host and operationally hardened microVM lifecycle; a gateway URL alone does not create microVM isolation. Daytona is an optional managed sandbox alternative; evaluate pricing, data residency, data retention and vendor lock-in before enabling it. Do not enable both as duplicate execution backends without a measured need.

## Mobile constraints

AETHER PWA can control configured remote devices and cloud browsers without installing an IDE or compiler on the user's phone. Controlling the user's actual physical Android apps still requires OS-authorized device setup such as ADB or a companion/accessibility service. If the user does not want that, use a cloud Android device instead.

## Current limitations

The automation hub can check worker health and submit tasks. It does not yet stream live events, poll status, cancel tasks, display browser/device screenshots, collect downloadable artifacts, manage persistent Appium commands, sync project files into OpenHands workspaces, or provide production multi-user identity and quotas. Do not mark any upstream runtime deployed or tested until a real worker and device/browser session pass an end-to-end test.
