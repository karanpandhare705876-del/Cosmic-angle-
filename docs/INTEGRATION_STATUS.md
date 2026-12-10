# AETHER Open-Source Integration Registry

This registry distinguishes code integration from deployment configuration and runtime verification.

| Project / component | AETHER capability | Adoption method | Current status | Notes |
|---|---|---|---|---|
| Ollama | Local/remote model inference | Server-side API adapter | **Code adapter added; runtime not yet verified** | Configure `OLLAMA_BASE_URL` and `OLLAMA_MODELS`; no model files on Android. |
| DeepSeek V4 | Cloud reasoning and coding model | Server-side OpenAI-compatible adapter | **Code adapter added; runtime not yet verified** | Configure `DEEPSEEK_API_KEY`; models allowlisted in the gateway: `deepseek-v4-pro`, `deepseek-v4-flash`. Official model/API availability and names should be rechecked before deployment. |
| OpenHands | Remote autonomous coding agent runtime | Authenticated Agent Server REST adapter | **Code adapter added; runtime not yet verified** | Configure Agent Server URL/session key and workspace root; AETHER maps a validated project ID to a pre-provisioned worker workspace and starts a task; no workspace files are copied from the browser yet. Agent Server must run in an isolated worker. |
| DroidRun / Mobilerun | Android/iOS UI automation | Evaluate SDK/service integration | Evaluation only | Requires permission-scoped device bridge and security review. |
| Mobilerun | Natural-language Android/iOS control | Remote service/SDK adapter | Selected for prototype; not integrated | MIT; physical Android setup currently requires ADB and its Portal/accessibility companion. |
| MobileUse | Alternative Android GUI agent | SDK/service adapter | Secondary evaluation | MIT; ADB-based real-device automation; compare reliability and device setup. |
| Appium | Deterministic mobile app automation/testing | WebDriver service adapter | Selected supporting tool; not integrated | Apache-2.0; strong for repeatable app tests, not a reasoning agent by itself. |
| Browser Use | Natural-language browser agent | Remote browser service/SDK | Selected for prototype; not integrated | MIT; browser agent can run remotely; hosted cloud is optional and may cost. |
| Playwright | Browser control, web app tests | Browser worker library | Selected foundation; not integrated | Apache-2.0; deterministic browser actions and test automation. |
| OpenHands | Autonomous software engineering | Remote agent service/API | Selected for prototype; not integrated | MIT; run on remote backend/sandbox, not on Android client. |
| Firecracker | Isolated code execution | Cloud worker infrastructure | Planned security layer; not integrated | Apache-2.0; requires suitable Linux/KVM host and operational hardening. |
| Daytona | Managed remote development sandboxes | Optional hosted SDK/service | Optional alternative; not integrated | Managed service option; evaluate pricing, data residency and vendor dependency before selection. |
| AETHER PWA | Mobile-first control surface | Existing AETHER application | Existing foundation | Keep the phone client lightweight; no full IDE/toolchain bundled. |

## DeepSeek V4 gateway configuration\n\nSet `DEEPSEEK_API_KEY` as a server-only secret. The AETHER gateway calls the official OpenAI-compatible chat completions endpoint; keys are never sent to the browser. The current model allowlist is `deepseek-v4-pro` and `deepseek-v4-flash`. This adapter is a text-chat integration, not an autonomous coding agent by itself.\n\n## OpenHands Agent Server configuration\n\nSet `OPENHANDS_AGENT_SERVER_URL`, `OPENHANDS_SESSION_API_KEY`, `OPENHANDS_WORKSPACE_ROOT`, and optionally `OPENHANDS_LLM_API_KEY`, `OPENHANDS_LLM_MODEL`, and `OPENHANDS_LLM_BASE_URL`. If the optional LLM key is omitted, the gateway may use `DEEPSEEK_API_KEY` with the default OpenHands model `deepseek/deepseek-v4-pro`. Keep the Agent Server on a private network behind TLS/authentication. Its workspace must be a disposable, isolated worker volume—not the AETHER server root or a host-wide directory. The adapter starts tasks and returns the upstream conversation response; it does not yet provide streaming events, diff review, cancellation, per-user workspace isolation, or artifact sync. Runtime compatibility must be verified with a deployed Agent Server before marking it tested.\n\n## Ollama gateway configuration

Set these server environment variables:

- `OLLAMA_BASE_URL`: trusted Ollama server base URL, for example `http://127.0.0.1:11434` when Ollama runs on the same server, or a private-network HTTPS endpoint for a separate trusted host.
- `OLLAMA_MODELS`: comma-separated model allowlist, for example `qwen2.5-coder:7b,llama3.2`.

Do not put these settings in browser storage or expose an unauthenticated Ollama endpoint publicly. AETHER's gateway token protects the AETHER API; network-level controls must separately protect the Ollama service.

## Verification status

The source adapter and UI selection are committed code, not proof of a live Ollama connection. DeepSeek and OpenHands adapters are also committed code; neither has been runtime-verified yet. Runtime verification requires a deployed gateway, a reachable configured Ollama server, an available listed model, and a successful test prompt. Build/typecheck/CI status must be recorded separately.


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
