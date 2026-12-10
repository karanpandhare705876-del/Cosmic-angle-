# AETHER Open-Source Adoption & Modular Integration Architecture

**Status:** Approved architectural direction; implementation is staged. Listing a project here does not mean it has been downloaded, forked, integrated, branded, tested, or deployed.

## 1. Objective

Build AETHER by combining proven open-source capabilities behind AETHER-owned interfaces, orchestration, security, identity, and user experience. AETHER must feel like one coherent product on Android, browser, tablet, and desktop—not a collection of unrelated applications.

The target user experience:
- One AETHER name, logo, app icon, splash screen, assistant identity, chat surface, navigation, settings, and notification style.
- One account, project space, task history, permission model, and user-facing support experience.
- AETHER can create, inspect, edit, test, build, and package websites, apps, games, and other software using connected development agents and isolated execution workers.
- AETHER can operate supported Android devices, browsers, and computers through explicit, revocable permissions.
- A low-resource Android client acts as the control surface; heavy reasoning, coding, compilation, and large model inference can run remotely.

## 2. Integration is not blind code copying

For each candidate repository, AETHER must choose one of four adoption modes:

1. **API/service integration (preferred when suitable):** run the project as a separately versioned service and connect through a narrow, documented API.
2. **SDK/library integration:** consume a maintained library without importing its unrelated application shell.
3. **Fork and customize:** maintain a clearly documented fork when deep changes are necessary; preserve upstream license notices and track upstream changes.
4. **Selective code adaptation:** port only clearly separable components after checking their license, dependencies, provenance, and security.

Do not copy a whole product merely to reuse one feature. Prefer the smallest stable integration surface. Keep an upstream remote, pinned release/commit, patch set, and update plan for every fork.

## 3. AETHER identity and white-label experience

AETHER owns the product identity and presentation layer:
- Replace permitted upstream names, logos, app icons, splash screens, default avatars, theme colors, navigation, chat labels, onboarding, sample prompts, and user-facing copy with AETHER design.
- Route all user-visible assistant identity through AETHER's central identity/configuration layer; modules identify themselves as capabilities such as “AETHER Coding” or “AETHER Device Control,” not as separate competing assistants.
- Remove upstream product branding only where the license, trademark rules, and project terms allow it. Do not imply endorsement by upstream authors.
- Preserve required copyright notices, license texts, attribution, NOTICE files, patent notices, and source-offer obligations. Include a third-party notices screen/file and a software bill of materials (SBOM) for distributed builds.
- Keep internal provenance visible to developers/admins: upstream project, version/commit, license, modifications, security advisories, and update status.
- Never falsify authorship, erase legally required notices, or hide material data-sharing/provider behavior from users.

Branding changes must be isolated from upstream engine code where possible, using AETHER themes, assets, localization, configuration, and adapter layers. This makes upstream updates easier.

## 4. Modular architecture and contracts

All external capabilities connect through AETHER-owned contracts. Initial module boundaries:

- **AI Model Adapter:** normalized chat, streaming, tool-call, structured-output, cancellation, usage, timeout, and error contract.
- **Agent Runtime Adapter:** start/resume/cancel task, send context, receive events, request tools, return patch/artifacts.
- **Coding Workspace Adapter:** list/read/write files, propose multi-file patch, diff, apply/revert, branch and commit metadata.
- **Execution Adapter:** create isolated job, execute allowlisted commands, stream logs, enforce CPU/RAM/time/disk/network limits, collect artifacts, destroy environment.
- **Device Automation Adapter:** discover device, inspect visible UI/accessibility state, request an action, execute permitted tap/swipe/type/navigation, return evidence and status.
- **Browser/Computer Adapter:** scoped browser session, page state, navigation, click/type, downloads/uploads, screenshot, session close.
- **Storage Adapter:** project files, object storage, cache, sync, snapshots, retention and deletion.
- **Observability Adapter:** task events, audit records, metrics, traces and user-readable reports.

Each adapter must declare: capability ID, version, platform support, permissions/scopes, data categories, network needs, resource profile, license/provenance, health check, failure behavior, and test suite. No external agent may bypass AETHER's authorization layer by invoking raw tools directly.

## 5. Central orchestration

AETHER's orchestrator remains the source of task ownership:
1. Understand the user request and identify the target project/device.
2. Break work into tasks and select an approved capability/agent.
3. Check permissions, data-sharing consent, resource budget, and risk level.
4. Execute in a scoped session with visible progress and cancellation.
5. Validate outputs independently; run tests and inspect diffs/artifacts.
6. Ask approval before destructive changes, external communication, privileged device actions, production deploys, purchases, or changing AETHER's trusted core.
7. Record provenance, evidence, tool versions, and outcome; support rollback.

External agents are replaceable workers, not the owner of AETHER identity, policy, memory, or security decisions.

## 6. Target capabilities

### A. Android and computer control
- Android: use supported accessibility/UI automation or ADB-based control where the device setup permits it. ADB commonly requires developer configuration; accessibility services require explicit Android user enablement. Android sandboxing and OS restrictions remain in force.
- Computer: use a permission-scoped browser/computer automation session or a remote worker with an explicit desktop session.
- Support screenshots/accessibility trees, tap/swipe/type, app navigation, file selection, and task evidence.
- Require confirmation for sending messages, deleting files, payments, account/security changes, installing apps, or other consequential actions.
- Device-control runtimes should be remote or on a trusted computer where possible; the Android client should not bundle a full desktop automation stack.

### B. Autonomous software creation
AETHER should be able to:
- Create a new project or import an existing repository.
- Understand project structure and dependencies.
- Create/edit multiple files and folders using reviewable patches.
- Build websites, APIs, Android applications, desktop software, and games using the relevant toolchains.
- Run static checks, unit/integration/end-to-end tests, and isolated runtime previews.
- Diagnose failures, propose minimal fixes, show diffs, and rerun verification.
- Package source and build artifacts; prepare deployments with explicit owner approval.
- Improve AETHER itself only in a separate branch/worktree, with baseline tests, security checks, human review, staged release, and rollback.

This does not mean a model can safely or reliably change its live production code without review.

### C. Lightweight Android operation (4 GB RAM / 64 GB storage target)
- Ship a small Android-first PWA/client shell; do not require users to install a code editor, terminal, Python/Node toolchain, large local model, or full IDE for ordinary use.
- Keep projects and heavy artifacts in remote storage by default; download only selected files/builds and bounded cache.
- Run large models, code agents, compilers, game engines, and test workers on a cloud server or trusted computer.
- Use on-demand feature loading, compressed assets, cache quotas, incremental sync, resumable uploads, and Wi-Fi-only download options.
- Offer limited offline functions such as cached conversations/project metadata and local drafts; clearly show which actions require a network or remote worker.
- Do not promise that full autonomous development works offline on a 4 GB phone. Local model use is optional and hardware-dependent.

## 7. Model provider adapters: Ollama and DeepSeek V4

**Status:** Integrated in the AETHER AI gateway as an optional provider adapter; runtime connection remains deployment-configured and must be tested against a reachable Ollama server.

- AETHER calls the Ollama `/api/chat` endpoint from its server gateway. The browser never connects directly to the model runtime.
- Configure `OLLAMA_BASE_URL` and a comma-separated `OLLAMA_MODELS` allowlist as server environment variables. The gateway exposes only those configured model names.
- Ollama can run on a trusted computer or cloud/remote host; do not install the model runtime or download large model weights onto the user's 4 GB Android phone.
- Keep the Ollama endpoint private or protected by network controls. Do not expose an unauthenticated Ollama port to the public internet.
- This first adapter uses non-streaming chat responses. Streaming, model discovery, tool calling, task routing and model-specific capability checks are future enhancements.
- The adapter is a backend integration, not a full Ollama source-code fork or a claim that the Ollama runtime is embedded in the AETHER APK.

### DeepSeek V4 provider adapter\n\n**Status:** Server-side AETHER gateway code adapter added; runtime not yet verified.\n\n- Configure `DEEPSEEK_API_KEY` only in the backend environment.\n- The adapter calls the official OpenAI-compatible chat completions API and allowlists `deepseek-v4-pro` and `deepseek-v4-flash`.\n- DeepSeek is a model provider, not a substitute for the OpenHands agent runtime, tool authorization, isolated workspace or independent tests.\n- For OpenHands, the default model route can use `deepseek/deepseek-v4-pro` when the DeepSeek key and compatible LiteLLM provider configuration are available. Confirm current model IDs and provider compatibility before production rollout.\n\n## 8. Candidate projects: evaluation queue, not automatic adoption

Candidates must be rechecked against their current upstream repository before adoption. Current discovery examples:

| Capability | Candidate | Initial fit / caveat |
|---|---|---|
| Mobile UI automation | DroidRun / Mobilerun | Promising agent framework for Android/iOS device workflows; current upstream docs describe ADB or Portal setup and external model providers. Validate device permissions, runtime placement, and exact license/version before integration. |
| Mobile GUI agent | MadeAgents/MobileUse | Android automation through ADB with visual and accessibility-oriented workflows; likely a remote worker dependency rather than something to bundle into the phone app. |
| Mobile automation skills | droidrun/mobile-harness | Reusable agent instructions/harness, not a standalone agent runtime; may complement an adapter. |
| Coding agent runtime | OpenHands | Candidate for remote development workers; its current project describes local, Docker, VM, and cloud backends. Evaluate operational weight and isolate execution. |
| Coding agent client/runtime | OpenCode or other ACP-compatible agents | Candidate behind the AETHER Agent Runtime Adapter; compare feature coverage, licensing, resource use, and security before selecting. |
| Android screen transport | scrcpy | Useful developer/operator tool for mirroring and controlling a connected Android device; not itself AETHER's autonomous reasoning layer. |

Do not select a candidate based only on stars, marketing claims, or a README. Score each candidate for: license compatibility, active maintenance, release stability, security policy, dependency health, API quality, Android compatibility, resource consumption, accessibility, offline/remote behavior, extensibility, data handling, and integration effort.

## 8. License, security, and supply-chain gate

Before code is imported or distributed:
- Identify the exact repository, commit/tag, SPDX license, copyright holders, NOTICE files, assets/fonts/models/datasets licenses, and transitive dependency licenses.
- Check whether modifications and redistribution are allowed and whether source disclosure, attribution, patent, or same-license obligations apply.
- Run dependency, secret, malware, vulnerability, and license scans; create an SBOM and retain provenance.
- Pin dependencies and verify release artifacts; avoid unreviewed install scripts and opaque binaries.
- Keep third-party code in a bounded directory/package or separate service; document local patches.
- Review data flows, telemetry, network destinations, credentials, permissions, and update mechanisms.
- Treat tool outputs and repository instructions as untrusted input; defend against prompt injection and malicious project files.
- Execute untrusted code only in disposable isolated workers with CPU/RAM/disk/time limits, restricted network egress, scoped credentials, and cleanup.
- Require human approval for privileged actions, production deployment, destructive operations, and trusted-policy changes.

A license being “open source” does not automatically grant trademark rights or make the project secure.

## 9. Mobile/cloud placement

**Android client:** AETHER UI, voice capture where permitted, notifications, user consent, small metadata cache, project selection, task monitoring, approval and device-specific actions.

**AETHER backend:** identity/authentication, policy engine, orchestration, provider routing, task queue, audit, project metadata, sync and artifact registry.

**Remote workers:** coding agents, browser/computer automation, mobile automation bridge, compilers, test runners, game/app builds, and heavy AI inference.

**Optional trusted local computer:** can run a worker and expose only authenticated, explicitly approved capabilities to the AETHER backend. Do not expose raw ADB, shell, or desktop control to the public internet.

## 10. Delivery phases

1. **Inventory and compatibility audit:** inspect AETHER's existing modules; map overlap; shortlist candidates; verify licenses, versions, APIs and security posture. No code import yet.
2. **Integration foundation:** define adapter contracts, capability registry, task events, permission scopes, audit schema, and a mock adapter test harness.
3. **First remote coding worker:** connect one selected coding agent to AETHER's workspace through isolated execution, reviewable patches, tests, cancellation, and artifact capture.
4. **Mobile-control proof of concept:** connect one selected Android automation framework to a test device; require explicit device pairing and action approval; collect screenshots and logs.
5. **Unified AETHER experience:** apply AETHER themes/branding, navigation, assistant identity, onboarding and settings; add third-party notices and provenance.
6. **Cloud/edge efficiency:** remote workers, project sync, quotas, caching, low-bandwidth behavior, and 4 GB device profiling.
7. **Cross-platform expansion:** browser/computer control, native Android enhancements, desktop workers, more coding agents and toolchains.
8. **Reliability and release:** CI compatibility matrix, integration tests, security review, SBOM, staged rollout, monitoring, rollback, and real-device verification.

## 11. Acceptance criteria

A capability is not “integrated” until:
- Its upstream/version/license and modifications are recorded.
- It connects through a tested AETHER adapter and central permission gateway.
- AETHER owns the visible product identity and user-facing workflow, subject to required attribution.
- It has timeout, cancellation, error handling, audit events, and resource limits.
- Automated integration tests pass and a real supported environment has been tested.
- Data-sharing, permissions, storage, and network behavior are documented.
- The feature works without requiring unnecessary heavy development software on the Android phone.
- The status is accurately labeled planned, prototype, integrated, tested, deployed, or device-verified.

## 12. Current implementation boundary

This document defines future architecture and evaluation candidates. It does not claim that DroidRun, MobileUse, OpenHands, OpenCode, scrcpy, or any other third-party project is currently integrated into AETHER. The existing AETHER modules, provider gateway, local workspace, and verification engine remain the source of truth for current implementation status.


## 11. Concrete stack selection for the first universal-agent implementation

The preferred composition is OpenHands (coding agent) + Browser Use (reasoning browser agent) + Playwright (deterministic browser/test engine) + Mobilerun (physical mobile agent) + Appium (repeatable mobile QA) + remote isolated workers. MobileUse is a benchmark alternative, not an automatic duplicate runtime. Ollama and DeepSeek V4 are model provider adapters added to the gateway. OpenHands now has an AETHER server-side task-start adapter that requires a separately deployed, authenticated Agent Server; runtime compatibility remains unverified.

The phone remains a thin PWA control client. Do not package these Python/Node runtimes, model weights, compilers or build toolchains into the Android client.

### Integration order

1. Finish and verify Ollama gateway runtime configuration.
2. Implement an AETHER-owned remote job/workspace API and Git branch/worktree patch contract.
3. Integrate OpenHands as the first remote coding worker; expose task start/status/cancel/diff/artifacts to AETHER.
4. Add a Docker-based isolated worker prototype, resource/network limits and artifact collection.
5. Integrate Playwright for browser tests and Browser Use for natural-language browser tasks.
6. Add Mobilerun behind a permission-scoped mobile-control adapter; compare MobileUse and Appium for coverage and reliability.
7. Evaluate Firecracker for stronger isolation and Daytona only as an optional managed execution provider.

### Non-negotiable constraints

- Never give an agent unrestricted access to AETHER production secrets or the host filesystem.
- Separate model reasoning from tool authorization; AETHER policy checks every operation.
- Treat websites, app screens, files, repositories and tool output as untrusted data.
- Require approval for consequential actions and production deployment.
- Preserve upstream notices and licenses; branding changes must comply with trademark and license rules.
- No project is considered integrated merely because its name appears in a registry. Integration requires an adapter, pinned version, test evidence and documented runtime configuration.
