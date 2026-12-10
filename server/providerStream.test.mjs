import { describe, expect, it, vi } from "vitest";
import { consumeProviderStream } from "./providerStream.mjs";

function streamOf(chunks) {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk));
      controller.close();
    }
  });
}

describe("consumeProviderStream", () => {
  it("assembles OpenAI SSE deltas and ignores [DONE]", async () => {
    const onDelta = vi.fn();
    const result = await consumeProviderStream("openai", streamOf([
      'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":" world"}}]}\n\n',
      "data: [DONE]\n\n"
    ]), onDelta);
    expect(result).toBe("Hello world");
    expect(onDelta.mock.calls.map(([value]) => value)).toEqual(["Hello", " world"]);
  });

  it("handles CRLF and split network chunks", async () => {
    const result = await consumeProviderStream("deepseek", streamOf([
      'data: {"choices":[{"delta":{"content":"split',
      '"}}]}\r\n\r\n'
    ]), () => {});
    expect(result).toBe("split");
  });

  it("reads Anthropic text_delta events and ignores non-text events", async () => {
    const result = await consumeProviderStream("anthropic", streamOf([
      'event: content_block_start\ndata: {"type":"content_block_start","content_block":{"type":"text","text":""}}\n\n',
      'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Claude"}}\n\n',
      'event: message_stop\ndata: {"type":"message_stop"}\n\n'
    ]), () => {});
    expect(result).toBe("Claude");
  });

  it("reads Gemini candidate parts", async () => {
    const result = await consumeProviderStream("gemini", streamOf([
      'data: {"candidates":[{"content":{"parts":[{"text":"Gemini"}]}}]}\n\n'
    ]), () => {});
    expect(result).toBe("Gemini");
  });

  it("reads Ollama newline-delimited JSON", async () => {
    const result = await consumeProviderStream("ollama", streamOf([
      '{"message":{"content":"Olla"}}\n',
      '{"message":{"content":"ma"}}\n',
      '{"done":true}\n'
    ]), () => {});
    expect(result).toBe("Ollama");
  });

  it("rejects empty or unsupported provider streams", async () => {
    await expect(consumeProviderStream("openai", streamOf(["data: [DONE]\n\n"]), () => {}))
      .rejects.toThrow("no text response");
  });

  it("supports final event without a trailing blank line", async () => {
    const result = await consumeProviderStream("openai", streamOf([
      'data: {"choices":[{"delta":{"content":"final"}}]}'
    ]), () => {});
    expect(result).toBe("final");
  });

  it("surfaces provider errors embedded in an SSE stream", async () => {
    await expect(consumeProviderStream("openai", streamOf([
      'data: {"error":{"message":"Model is unavailable"}}\\n\\n'
    ]), () => {})).rejects.toThrow("Model is unavailable");
  });

  it("surfaces Ollama NDJSON error messages", async () => {
    await expect(consumeProviderStream("ollama", streamOf([
      '{"error":"model not found"}\\n'
    ]), () => {})).rejects.toThrow("model not found");
  });
});
