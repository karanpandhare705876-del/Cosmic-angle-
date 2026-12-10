# AETHER Open-Source AI Engine Integration

## Product direction

AETHER is the user-facing product and owns the identity, navigation, account, chat history, permissions, and mobile-first experience. Ollama and OpenHands are integrated as backend engines rather than copied wholesale into the React application.

## Engine responsibilities

### Ollama — model runtime

Official project: https://github.com/ollama/ollama  
Official API reference: https://docs.ollama.com/api

Planned AETHER capabilities:
- Connect to a self-hosted Ollama server over a private, authenticated network.
- Discover installed models from `GET /api/tags`.
- Chat using Ollama's `POST /api/chat` streaming API.
- Later add supervised model pull, progress, model details, running-model visibility, copy and delete controls.
- Offer model-specific capability metadata and sensible mobile-friendly model recommendations.

Current implementation:
- The AETHER gateway reads `OLLAMA_BASE_URL`.
- `GET /api/providers` now queries `/api/tags` and returns discovered installed model names.
- A provider is reported as configured only when the Ollama server is reachable and at least one model is available.
- Chat requests continue through AETHER's server gateway; the Android browser/PWA does not connect directly to a private Ollama host.

### OpenHands — supervised coding agent

Official project: https://github.com/OpenHands/OpenHands  
Agent Server architecture: https://docs.openhands.dev/sdk/arch/agent-server

Planned AETHER capabilities:
- Start and manage coding-agent conversations for a selected AETHER project.
- Provide a secure, isolated project workspace rather than exposing the AETHER host filesystem.
- Stream task progress and agent events into AETHER.
- Support repository understanding, multi-file edits, terminal commands, tests, debugging, and review.
- Require user approval for consequential actions, network access, secrets, deployments, and destructive changes.
- Keep task history, logs, diffs, and verification results visible in AETHER.

Current implementation:
- AETHER has initial `/api/openhands/health` and `/api/openhands/tasks` routes.
- The task route requires explicit `confirmed: true` and uses server-side credentials.
- The current route can safely sync up to 30 selected project files (400 KB total) into a project-scoped workspace and request a task from a configured OpenHands Agent Server. This only works when the same persistent volume is mounted at the configured path on both services; the feature is blocked unless `OPENHANDS_SHARED_WORKSPACE=true` is explicitly set. The browser IDE task UI now asks for confirmation before sending project files. Live conversation-event streaming, task stop/resume, result retrieval, and full task-management UI remain incomplete.
- Do not enable this route in production until the workspace is isolated, project mounts are scoped, authentication is tested, and the exact Agent Server API version is validated.

## Mobile architecture

Android is the control surface, not the place to run large model weights or privileged coding containers by default:
1. AETHER PWA / Android app: chat, model selection, task controls, approvals, progress, diffs, and results.
2. AETHER gateway: authentication, policy checks, provider routing, audit events, and scoped project transfer.
3. Ollama service: runs on a suitable always-on computer or private cloud host; models remain on that host.
4. OpenHands Agent Server: runs separately with a sandboxed Docker/VM execution backend and scoped project workspaces.
5. Storage: persist project/task data and backups independently from ephemeral app/browser storage.

Do not expose Ollama's unauthenticated default port or an OpenHands Agent Server directly to the public internet. Put them behind a private network or authenticated gateway, use TLS, rotate credentials, and restrict outbound network access for coding sandboxes.

## Deployment environment

AETHER's Render blueprint now declares these optional variables:
- `OLLAMA_BASE_URL`
- `OLLAMA_MODELS` (optional fallback/allow-list; discovered server models take priority)
- `OPENHANDS_AGENT_SERVER_URL`
- `OPENHANDS_SESSION_API_KEY`
- `OPENHANDS_LLM_API_KEY`
- `OPENHANDS_LLM_MODEL`
- `OPENHANDS_LLM_BASE_URL`
- `OPENHANDS_WORKSPACE_ROOT`
- `OPENHANDS_SHARED_WORKSPACE=true` only after the exact same persistent volume path is mounted on both the AETHER gateway and OpenHands Agent Server; the default is false and task launches are blocked until explicitly enabled.

These are configuration slots, not evidence that either service has been deployed. A basic free web-service instance is not a suitable host for a full Ollama model runtime plus OpenHands sandbox workers. Deploy those as separately managed services on infrastructure with sufficient CPU/RAM/GPU and persistent storage. Keep provider secrets in the server's secret manager, never in the mobile app or repository.

## Branding, source, and licensing

AETHER owns its product name, logo, navigation, and user-facing design. Keep required upstream copyright and license notices for any redistributed source or binaries. The upstream Ollama and OpenHands repositories currently publish MIT licenses; retain their license texts and attribution when bundling or modifying their code. Do not imply AETHER is the original publisher of either upstream project.

## Acceptance gates before calling the engines complete

- Ollama: authenticated/private connectivity, model discovery, actual chat, stream cancellation, error handling, model pull/delete safety, persistent model storage, and Android UI testing.
- OpenHands: health check, scoped project sync, isolated workspace, live event streaming, task stop/resume, diff review, real test execution, explicit approvals, audit trail, and Android UI testing.
- AETHER: no secret leakage, no direct mobile access to privileged services, rate limits, safe failure behavior, and successful CI plus end-to-end tests.

This is a staged integration roadmap. A listed future capability is not implemented merely because it appears here.


## Ollama model management update

AETHER Chat now provides a user-confirmed model download control. The AETHER gateway validates model identifiers, proxies Ollama's `/api/pull` NDJSON stream, enforces a 20-minute timeout, and reports download progress in the UI. Installed models are refreshed through the existing provider discovery endpoint. Model deletion is intentionally not exposed until a stronger destructive-action review flow is implemented.
