# OpenHands Agent Server — AETHER Deployment Notes

**Status:** AETHER server-side task-start adapter is committed. A live OpenHands Agent Server has not yet been deployed or runtime-tested.

## Architecture

- AETHER remains the product UI, identity, permission gate and orchestrator.
- OpenHands Software Agent SDK / Agent Server runs as a separate remote coding worker.
- AETHER calls only its own authenticated gateway routes; browser clients never receive the OpenHands session key or model API key.
- The Android PWA remains a thin control surface. Python, agent tools, model inference and project execution stay on the remote worker.

OpenHands' current Agent Server exposes HTTP and WebSocket APIs for conversations and workspace operations. Its API supports a session key through the `X-Session-API-Key` header. See the upstream [Agent Server documentation](https://github.com/OpenHands/docs/blob/main/sdk/arch/agent-server.mdx) and [Software Agent SDK](https://github.com/OpenHands/software-agent-sdk).

## Worker setup

1. Provision a dedicated Linux VM/container for OpenHands. Do not run untrusted agent commands on the public AETHER web process or a shared host.
2. Install and pin a reviewed OpenHands Software Agent SDK / Agent Server release. Follow the upstream installation instructions for that release.
3. Provision a project workspace volume mounted inside the Agent Server environment. Use disposable project directories and avoid mounting host home directories, Docker sockets, SSH credentials or production secrets.
4. Generate and configure the upstream session key and secret key:

```bash
export OH_SESSION_API_KEYS_0="$(openssl rand -hex 32)"
export OH_SECRET_KEY="$(openssl rand -hex 32)"
```

5. Start the Agent Server on a private interface or behind a private TLS reverse proxy:

```bash
python -m openhands.agent_server --host 127.0.0.1 --port 8000
```

6. Check the upstream health endpoint from the worker network: `GET /health`. Do not expose an unauthenticated Agent Server publicly; it can execute commands and read/write workspace files.

## AETHER gateway environment

Configure these on the AETHER Node server only:

```bash
OPENHANDS_AGENT_SERVER_URL=http://127.0.0.1:8000
OPENHANDS_SESSION_API_KEY=<same-value-as-OH_SESSION_API_KEYS_0>
OPENHANDS_WORKSPACE_ROOT=/workspace/aether-projects

# DeepSeek V4 model used by the OpenHands agent:
DEEPSEEK_API_KEY=<server-side-secret>
OPENHANDS_LLM_MODEL=deepseek/deepseek-v4-pro
OPENHANDS_LLM_BASE_URL=https://api.deepseek.com
# Optional override if OpenHands should use a different provider key:
# OPENHANDS_LLM_API_KEY=<server-side-secret>
```

If AETHER and OpenHands run in different containers or hosts, `OPENHANDS_WORKSPACE_ROOT` must resolve to the corresponding pre-provisioned path inside the OpenHands worker (for example, via a deliberately shared project volume). AETHER does not create or sync project files into that volume yet. Do not assume that a path on the AETHER gateway automatically exists on the OpenHands host.

The AETHER gateway uses the DeepSeek key only on the server. DeepSeek's official V4 announcement documents the OpenAI-compatible API and model identifiers; re-check current official model names before deployment: [DeepSeek V4 announcement](https://deepseek.com/en/news/v4-preview/).

## AETHER routes

- `GET /api/openhands/health` — checks whether the configured Agent Server is reachable.
- `POST /api/openhands/tasks` — accepts `{ "project": "project-id", "task": "..." }`, validates the project identifier, and starts an OpenHands conversation in the configured workspace path.

The task-start route returns HTTP 202 and the upstream conversation response. AETHER does **not** yet provide:
- browser-to-worker project upload or Git clone/sync;
- per-user/per-branch workspace provisioning and isolation;
- event streaming, task polling UI or cancellation;
- diff review/apply, test-result ingestion or artifact download;
- multi-user authentication, quotas and audit UI.

Use this as a controlled single-operator prototype only. The current shared gateway token is not production multi-user authentication. Never point the worker at a production repository or valuable data until isolation, backups, workspace scoping, network egress controls and human approval gates are verified.

## Next implementation milestones

1. Add project import/sync into a unique remote workspace and Git branch/worktree per task.
2. Add OpenHands event streaming and task status/cancel APIs behind AETHER authorization.
3. Return changed-file diffs and test/build artifacts for independent AETHER verification.
4. Add approval before applying patches or deploying.
5. Run a live integration test against a disposable worker and record evidence before changing status to runtime-verified.
