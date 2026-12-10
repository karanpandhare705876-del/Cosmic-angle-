const readDelta = (provider, event) => {
  if (provider === "openai" || provider === "deepseek" || provider === "groq") {
    const value = event?.choices?.[0]?.delta?.content;
    return typeof value === "string" ? value : "";
  }
  if (provider === "anthropic") {
    return event?.type === "content_block_delta" && event?.delta?.type === "text_delta" && typeof event.delta.text === "string"
      ? event.delta.text : typeof event?.delta?.text === "string" ? event.delta.text : "";
  }
  if (provider === "gemini") {
    return event?.candidates?.[0]?.content?.parts?.map((part) => typeof part?.text === "string" ? part.text : "").join("") || "";
  }
  if (provider === "ollama") {
    return typeof event?.message?.content === "string" ? event.message.content : "";
  }
  return "";
};

function parseEventBlock(provider, block, onDelta) {
  const lines = block.split(/\r?\n/);
  const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).replace(/^ /, ""));
  if (!data.length) {
    const raw = block.trim();
    if (!raw || raw.startsWith(":")) return "";
    data.push(raw);
  }
  const payload = data.join("\n").trim();
  if (!payload || payload === "[DONE]") return "";
  let event;
  try { event = JSON.parse(payload); } catch { return ""; }
  const providerError = event?.error?.message
    || event?.error?.error
    || (typeof event?.error === "string" ? event.error : "")
    || (event?.type === "error" && typeof event?.message === "string" ? event.message : "");
  if (providerError) throw new Error(String(providerError).slice(0, 400));
  const delta = readDelta(provider, event);
  if (delta) onDelta(delta);
  return delta;
}

/**
 * Reads OpenAI/DeepSeek/Anthropic/Gemini SSE or Ollama NDJSON streams.
 * Returns the complete text while emitting each text delta.
 */
export async function consumeProviderStream(provider, body, onDelta) {
  if (!body || typeof body.getReader !== "function") throw new Error("The provider returned an unreadable stream.");
  let assembled = "";
  let buffer = "";
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const emit = (delta) => {
    if (!delta) return;
    assembled += delta;
    onDelta(delta);
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      if (provider === "ollama") {
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";
        for (const line of lines) emit(parseEventBlock(provider, line, () => {}));
      } else {
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() || "";
        for (const block of blocks) emit(parseEventBlock(provider, block, () => {}));
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) emit(parseEventBlock(provider, buffer, () => {}));
  } finally {
    reader.releaseLock();
  }
  if (!assembled) throw new Error("The provider returned no text response.");
  return assembled;
}
