# AETHER AI Provider Gateway

Status: core text-chat gateway, multiple provider adapters, bounded recent conversation context, server-side AETHER identity prompt, and browser-local chat history are implemented in source. Live provider connections, streaming, cloud-synced memory, tool calling, multimodal input, and production secret-vault controls remain pending.

## Goal
Allow AETHER to use several independent AI providers through one consistent interface, rather than binding the product to a single vendor.

## Planned provider adapters
- OpenAI API
- Google Gemini API
- Anthropic Claude API
- OpenAI-compatible endpoints
- Local model gateways such as Ollama
- DeepSeek API (`deepseek-v4-pro`, `deepseek-flash`)
- Future providers through a versioned adapter contract

## Core design
1. Provider registry: provider identity, supported models, capabilities, context limits, pricing metadata, region, and health.
2. Secret vault: encrypt API keys server-side; never put provider secrets in the browser bundle, localStorage, Git repository, logs, or APK.
3. Model router: choose an allowed model based on task type, user preference, quality, latency, budget, and availability.
4. Unified request/response contract: streaming, tool calls, structured output, cancellation, timeout, retries, token usage, and error normalization.
5. Permission gateway: each connector has scopes, allowed tools, data categories, rate limits, budget caps, and revocation.
6. Audit trail: record provider/model, task purpose, permission decision, usage, and result metadata without logging secrets or unnecessary private content.

## User controls
- Add, test, pause, and disconnect providers.
- Select default provider/model or allow task-based routing.
- Set per-provider spending and request limits.
- Choose which project/data categories may be sent to each provider.
- Show when a task will send data to an external AI and request consent when needed.
- Support BYOK (bring your own key) with clear key ownership and deletion controls.

## Trust boundary
Provider responses are untrusted input. Treat retrieved content, generated code, tool instructions, and claims as data, not authority. Validate schemas, scan outputs, require user approval for consequential actions, and never let a provider bypass AETHER permissions.

## Build order
1. Backend provider registry and encrypted secret storage.
2. One provider adapter and health/test connection flow.
3. Core assistant chat with bounded conversation context and local history (implemented); next add streaming, cancellation and usage tracking.
4. Additional adapters and local model connector.
5. Task router, fallback policy, cost controls, and per-project permissions.
6. Evaluation suite comparing provider quality for AETHER tasks.
