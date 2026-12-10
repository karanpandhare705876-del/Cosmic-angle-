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


## Future expansion — AETHER Verification Intelligence
The Code Verification subsystem will grow into a layered reliability and release-assurance engine. These are planned capabilities, not claims about the current implementation:
- **Language-aware analysis:** real parsers, compiler/type diagnostics, linting, dead-code detection, complexity and maintainability metrics.
- **Security and supply-chain checks:** secret scanning, SAST, dependency vulnerability and license auditing, unsafe API detection, configuration/container/infrastructure scanning, SBOM, and artifact provenance.
- **Test intelligence:** AI-assisted unit/integration test generation, regression suites, browser end-to-end tests, coverage, mutation/property-based testing, and fuzzing.
- **Isolated execution:** disposable per-project containers or microVMs, resource/time limits, filesystem isolation, explicit network allowlists, and reproducible environments.
- **Agent-assisted repair:** evidence-linked root-cause analysis, minimal multi-file patches, independent review, diff approval, test-after-fix loops, regression comparison, and undo.
- **Cross-platform release assurance:** web/PWA/Android/desktop build matrices, CI quality gates, signed artifacts, staged rollout checks, monitoring, and rollback.
- **Adaptive policies:** beginner/standard/strict/production profiles, custom project rules, risk-based prioritization, and privacy-aware audit history.
- **Controlled self-improvement:** learn from approved fixes and test results, benchmark proposed checker/rule updates, version rule packs, require owner approval, and retain a known-good rollback baseline.

### Evidence levels (must remain distinct)
1. Heuristic/static scan — pattern-based findings only.
2. Parser/compiler/type/lint checks — language-tool diagnostics.
3. Build/package checks — whether configured build commands complete.
4. Isolated runtime tests — behavior observed in a disposable sandbox.
5. Security and release assurance — defined scans and release controls, never a blanket claim that software is “100% secure”.

Every report should identify which levels actually ran, tool versions, project revision, timestamp, findings, skipped checks, and limitations. AI-generated output is advisory until independently checked. Production deployment, permission escalation, and changes to AETHER's own trusted policies require explicit owner approval.


## Core AETHER Chat milestone (December 2026)
- The primary AETHER Chat surface is now the core assistant entry in the navigation.
- Chat sends a bounded recent conversation history to the selected provider; server-side AETHER identity/safety instructions are applied without exposing provider keys to the browser.
- The browser stores up to 50 recent chat messages locally with a clear-conversation control. This is device-local history, not cloud account memory or cross-device synchronization.
- DeepSeek V4 Pro is the preferred provider when configured; other configured providers remain selectable.
- Remaining core-chat work: verified live provider deployment, streaming/cancellation, durable encrypted account memory, tool permissions, multimodal file/image understanding, and automated evaluations.
