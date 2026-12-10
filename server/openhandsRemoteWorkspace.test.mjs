import { afterEach, describe, expect, it, vi } from "vitest";
import { prepareOpenHandsRemoteWorkspace, validateOpenHandsFiles } from "./openhandsRemoteWorkspace.mjs";

afterEach(() => vi.unstubAllGlobals());

describe("OpenHands remote workspace", () => {
  it("discovers the Agent Server home and uploads files into a project-scoped remote workspace", async () => {
    const calls = [];
    vi.stubGlobal("fetch", vi.fn(async (url, options = {}) => {
      calls.push({ url: String(url), options });
      if (String(url).endsWith("/api/file/home")) {
        return new Response(JSON.stringify({ home: "/home/openhands" }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }));

    const result = await prepareOpenHandsRemoteWorkspace(
      "https://agent.example///",
      "session-secret",
      "project_1",
      [{ name: "src/main.ts", content: "export const ok = true;" }, { name: "README.md", content: "# Demo" }]
    );

    expect(result).toEqual({
      workspace: "/home/openhands/aether-workspaces/project_1",
      filesWritten: 2,
      charactersWritten: 30
    });
    expect(calls).toHaveLength(3);
    expect(calls[0].url).toBe("https://agent.example/api/file/home");
    expect(calls[0].options.headers["X-Session-API-Key"]).toBe("session-secret");
    expect(calls[1].url).toContain(encodeURIComponent("/home/openhands/aether-workspaces/project_1/src/main.ts"));
    expect(calls[1].options.body.get("file")).toBeInstanceOf(Blob);
    expect(calls[2].url).toContain(encodeURIComponent("/home/openhands/aether-workspaces/project_1/README.md"));
  });

  it("rejects unsafe file paths before making a remote request", async () => {
    expect(() => validateOpenHandsFiles([{ name: "../secrets.txt", content: "no" }])).toThrow("unsafe file path");
    expect(() => validateOpenHandsFiles([{ name: "src\\main.ts", content: "no" }])).toThrow("unsafe file path");
  });

  it("rejects an invalid home directory returned by the Agent Server", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ home: "relative/home" }), { status: 200 })));
    await expect(prepareOpenHandsRemoteWorkspace("https://agent.example", "key", "demo", [{ name: "main.ts", content: "x" }]))
      .rejects.toThrow("invalid home directory");
  });

  it("fails closed when any upload is rejected", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url) => String(url).endsWith("/api/file/home")
      ? new Response(JSON.stringify({ home: "/home/openhands" }), { status: 200 })
      : new Response(JSON.stringify({ detail: "upload denied" }), { status: 403 })));
    await expect(prepareOpenHandsRemoteWorkspace("https://agent.example", "key", "demo", [{ name: "main.ts", content: "x" }]))
      .rejects.toThrow("upload denied");
  });
});
