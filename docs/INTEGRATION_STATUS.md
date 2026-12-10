# AETHER Open-Source Integration Registry

This registry distinguishes code integration from deployment configuration and runtime verification.

| Project / component | AETHER capability | Adoption method | Current status | Notes |
|---|---|---|---|---|
| Ollama | Local/remote model inference | Server-side API adapter | **Code adapter added; runtime not yet verified** | Configure `OLLAMA_BASE_URL` and `OLLAMA_MODELS`; no model files on Android. |
| DeepSeek V4 | Cloud reasoning and coding model | Server-side OpenAI-compatible adapter | **Code adapter added; runtime not yet verified** | Configure `DEEPSEEK_API_KEY`; models allowlisted in the gateway: `deepseek-v4-pro` and `deepseek-flash` (current Flash model ID). |
| OpenHands | Remote autonomous coding agent runtime | Authenticated Agent Server REST adapter | **Code adapter added; runtime not yet verified** | Configure Agent Server URL/session key and workspace root; AETHER maps a validated project ID to a pre-provisioned worker workspace and starts a task; no workspace files are copied from the browser yet. Agent Server must run in an isolated worker. |
| DroidRun / Mobilerun | Android/iOS UI automation | Unified Mobilerun adapter | **Gateway adapter added; worker bridge not deployed** | Requires Portal/ADB device setup, scoped device access and monitored execution. |

| MobileUse | Alternative Android GUI agent | Remote service adapter | **Gateway adapter added; worker bridge not deployed** | MIT; ADB-based Android automation; keep as a separately benchmarked alternative to Mobilerun. |
| Appium | Deterministic mobile app automation/testing | Authenticated WebDriver health/session adapter | **Health + restricted Android session routes added; runtime not verified** | Apache-2.0; device IDs must be explicitly allowlisted; not a reasoning agent. |
| Docker execution worker | Isolated remote project execution | Authenticated bounded job adapter | **Gateway adapter added; disposable worker not deployed** | Worker must enforce non-root, no host mounts, resource/time limits and default-deny network independently. |
| Browser Use | Natural-language browser agent | Authenticated remote worker adapter | **Gateway task adapter added; Browser Use worker not deployed** | MIT; worker must run the upstream library/CLI; hosted cloud may cost. |
| Playwright | Browser control, web app tests | Authenticated remote test-worker adapter | **Gateway task adapter added; Playwright worker not deployed** | Apache-2.0; browser binaries and tests remain on remote worker, not Android. |

| Firecracker | Isolated code execution | Optional worker bridge adapter | **Gateway bridge contract added; microVM infrastructure not deployed** | Apache-2.0; requires Linux/KVM, jailer, image lifecycle and host hardening. |
| Daytona | Managed remote development sandboxes | Optional worker bridge adapter | **Gateway bridge contract added; service not configured** | Managed service option; evaluate pricing, data residency and vendor dependency before selection. |
| AETHER PWA | Mobile-first control surface | Existing AETHER application | Existing foundation | Keep the phone client lightweight; no full IDE/toolchain bundled. |

## Automation worker gateway configuration

AETHER now exposes an authenticated integration health registry and task-dispatch routes for Browser Use, Playwright, Mobilerun, MobileUse and a Docker execution worker. These are AETHER gateway adapters—not proof that the upstream runtimes have been installed or deployed. Each bridge must implement the documented `/healthz` and `/v1/tasks` (or `/v1/jobs`) contract in `docs/AUTOMATION_WORKERS_DEPLOYMENT.md`. Appium has a health check plus restricted Android session creation/closure; device IDs must be allowlisted. Firecracker and Daytona are optional infrastructure bridges and remain unconfigured until their remote worker is provisioned.

## DeepSeek V4 gateway configuration

Set `DEEPSEEK_API_KEY` as a server-only secret. The AETHER gateway calls the official OpenAI-compatible chat completions endpoint; keys are never sent to the browser. The current model allowlist is `deepseek-v4-pro` and `deepseek-flash`. The chat endpoint also forwards a bounded recent conversation history (up to 20 messages / 40 KB) to preserve context. This adapter is a text-chat integration, not an autonomous coding agent by itself.

## OpenHands Agent Server configuration

Set `OPENHANDS_AGENT_SERVER_URL`, `OPENHANDS_SESSION_API_KEY`, `OPENHANDS_WORKSPACE_ROOT`, and optionally `OPENHANDS_LLM_API_KEY`, `OPENHANDS_LLM_MODEL`, and `OPENHANDS_LLM_BASE_URL`. If the optional LLM key is omitted, the gateway may use `DEEPSEEK_API_KEY` with the default OpenHands model `deepseek/deepseek-v4-pro`. Keep the Agent Server on a private network behind TLS/authentication. Its workspace must be a disposable, isolated worker volume—not the AETHER server root or a host-wide directory. The adapter starts tasks and returns the upstream conversation response; it does not yet provide streaming events, diff review, cancellation, per-user workspace isolation, or artifact sync. Runtime compatibility must be verified with a deployed Agent Server before marking it tested.

## Ollama gateway configuration

Set these server environment variables:

- `OLLAMA_BASE_URL`: trusted Ollama server base URL, for example `http://127.0.0.1:11434` when Ollama runs on the same server, or a private-network HTTPS endpoint for a separate trusted host.
- `OLLAMA_MODELS`: comma-separated model allowlist, for example `qwen2.5-coder:7b,llama3.2`.

Do not put these settings in browser storage or expose an unauthenticated Ollama endpoint publicly. AETHER's gateway token protects the AETHER API; network-level controls must separately protect the Ollama service.

## Verification status

The source adapters and UI are committed code, not proof of live connections. DeepSeek, OpenHands, Browser Use, Playwright, Mobilerun, MobileUse, Docker, Firecracker and Daytona workers still require their corresponding services and runtime verification. Appium also requires a reachable server and allowlisted device. Runtime verification requires a deployed gateway, a reachable configured Ollama server, an available listed model, and a successful test prompt. Build/typecheck/CI status must be recorded separately.


## Selected end-to-end stack

1. **Mobile UI:** existing AETHER PWA, later wrap with Capacitor only when native permissions/features are needed.
2. **AI model:** existing Ollama gateway adapter; optionally add cloud inference providers without exposing keys to the browser.
3. **Coding agent:** OpenHands remote agent service.
4. **Project tools:** Git-based workspace and isolated branch/worktree patches.
5. **Browser/computer:** Browser Use agent + Playwright execution and verification workers.
6. **Physical mobile device:** Mobilerun agent, with Appium for deterministic app QA. A physical Android device may need a companion/Portal and user-enabled accessibility/ADB permissions.
7. **Remote execution:** Docker-based per-task workers initially; evaluate Firecracker microVMs for stronger multi-tenant isolation. Daytona is an optional managed alternative, not a mandatory dependency.
8. **Build and test:** remote Node/TypeScript, Android SDK/Gradle, Python and game-engine workers selected per project.

## Important distinction: no editor install vs no device companion

AETHER can support creating, editing, building and testing projects entirely through the phone's browser/PWA without installing a code editor or compiler on the phone. However, direct control of the user's physical Android apps is a separate OS-level capability: Android may require an explicitly installed companion/automation service and user-granted permissions, or a configured ADB connection. If absolutely no companion is allowed, AETHER can still control a remote/cloud Android device, but cannot promise unrestricted control of the physical phone.
