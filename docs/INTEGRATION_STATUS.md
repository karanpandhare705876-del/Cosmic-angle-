# AETHER Open-Source Integration Registry

This registry distinguishes code integration from deployment configuration and runtime verification.

| Project / component | AETHER capability | Adoption method | Current status | Notes |
|---|---|---|---|---|
| Ollama | Local/remote model inference | Server-side API adapter | **Code adapter added; runtime not yet verified** | Configure `OLLAMA_BASE_URL` and `OLLAMA_MODELS`; no model files on Android. |
| OpenHands | Autonomous coding agent runtime | Evaluate SDK/API integration | Evaluation only | Do not import its entire UI into AETHER. |
| DroidRun / Mobilerun | Android/iOS UI automation | Evaluate SDK/service integration | Evaluation only | Requires permission-scoped device bridge and security review. |
| Browser/computer automation | Browser and desktop control | Evaluate compatible adapter | Evaluation only | Scoped sessions, approvals, audit logs. |

## Ollama gateway configuration

Set these server environment variables:

- `OLLAMA_BASE_URL`: trusted Ollama server base URL, for example `http://127.0.0.1:11434` when Ollama runs on the same server, or a private-network HTTPS endpoint for a separate trusted host.
- `OLLAMA_MODELS`: comma-separated model allowlist, for example `qwen2.5-coder:7b,llama3.2`.

Do not put these settings in browser storage or expose an unauthenticated Ollama endpoint publicly. AETHER's gateway token protects the AETHER API; network-level controls must separately protect the Ollama service.

## Verification status

The source adapter and UI selection are committed code, not proof of a live Ollama connection. Runtime verification requires a deployed gateway, a reachable configured Ollama server, an available listed model, and a successful test prompt. Build/typecheck/CI status must be recorded separately.
