import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { syncOpenHandsWorkspace } from "./openhandsWorkspace.mjs";

describe("syncOpenHandsWorkspace", () => {
  it("writes project files into a project-scoped workspace", async () => {
    const root = await mkdtemp(join(tmpdir(), "aether-openhands-"));
    try {
      const result = await syncOpenHandsWorkspace(root, "demo", [{ name: "src/main.ts", content: "export {};" }]);
      expect(result.filesWritten).toBe(1);
      expect(await readFile(join(root, "demo", "src", "main.ts"), "utf8")).toBe("export {};");
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it("rejects traversal and absolute paths", async () => {
    const root = await mkdtemp(join(tmpdir(), "aether-openhands-"));
    try {
      await expect(syncOpenHandsWorkspace(root, "demo", [{ name: "../outside.txt", content: "x" }])).rejects.toThrow("unsafe file path");
      await expect(syncOpenHandsWorkspace(root, "demo", [{ name: "/tmp/outside.txt", content: "x" }])).rejects.toThrow("unsafe file path");
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it("rejects a symlinked project workspace", async () => {
    const root = await mkdtemp(join(tmpdir(), "aether-openhands-"));
    const outside = await mkdtemp(join(tmpdir(), "aether-outside-"));
    try {
      await symlink(outside, join(root, "demo"), "dir");
      await expect(syncOpenHandsWorkspace(root, "demo", [{ name: "main.js", content: "x" }])).rejects.toThrow();
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });
});
