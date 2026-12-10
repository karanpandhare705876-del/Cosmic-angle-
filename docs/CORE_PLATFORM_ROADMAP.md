# AETHER Core Platform Roadmap

This roadmap distinguishes current implementation from future capabilities. A dashboard card is not proof that a subsystem works.

## Current implementation
- React + TypeScript + Vite responsive web shell.
- PWA foundation.
- Local browser workspace with multiple projects, file editing, import/export, and sandboxed HTML preview.
- Heuristic text-level preflight checks.
- GitHub Pages deployment workflow.
- Capacitor configuration and Android APK CI workflow (APK generation still being validated).

## Priority 1 — usable mobile app
- Get Android SDK setup and APK build passing.
- Test installation, app launch, navigation, storage, file import/export, and offline behavior on a real Android device.
- Add app icon/splash, back-button behavior, safe-area handling, and release signing.
- Keep web/PWA and Android builds from sharing incompatible asset base paths.

## Priority 2 — durable user workspace
- Authentication and account recovery.
- Cloud project storage, sync, conflict handling, backups, and device-to-device continuity.
- Local-first behavior with explicit sync status and offline queue.
- User settings, privacy controls, export and deletion.

## Priority 3 — AI provider gateway
- Secure backend and encrypted secrets.
- Provider adapters, model catalogue, health checks, unified API, task routing, usage/cost controls, and consent.
- Never expose API keys in client-side code.

## Priority 4 — knowledge and controlled improvement
- Versioned knowledge store with provenance and access controls.
- Feedback capture, retrieval, evaluation datasets, improvement proposals, approval workflow, and rollback.
- Connected AIs act as optional assistants/reviewers; independent validation remains mandatory.

## Priority 5 — coding agent and development environment
- Monaco/CodeMirror editor, project tree, search, terminal, Git integration.
- Agent planning, repository understanding, multi-file patching, test execution, reviewable diffs, and undo.
- Secure isolated execution service with resource/network limits.

## Priority 6 — reliability, security and deployment
- Static analysis, type checks, unit/integration/e2e tests, dependency and secret scanning.
- Threat modelling, least privilege, audit logs, rate limits, backups, monitoring, incident recovery.
- Signed production APK/AAB and staged releases.
- Expand modular intelligence domains only after shared platform foundations are reliable.
