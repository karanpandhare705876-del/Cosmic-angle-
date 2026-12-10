import { describe, expect, it } from "vitest";
import { inspectFile } from "./codeVerification";

const file = (name: string, content: string) => ({ id: name, name, language: "text", content });

describe("AETHER code preflight checks", () => {
  it("reports empty files", () => {
    expect(inspectFile(file("empty.js", " "))[0].message).toContain("empty");
  });

  it("reports an unmatched opening bracket with a line number", () => {
    const findings = inspectFile(file("main.js", "const value = {\n  answer: 42;"));
    expect(findings.some(item => item.severity === "error" && item.line === 1)).toBe(true);
  });

  it("ignores bracket characters inside strings and comments", () => {
    const findings = inspectFile(file("safe.js", 'const text = "}"; // ]\n/* { */'));
    expect(findings.some(item => item.severity === "error")).toBe(false);
  });

  it("parses JSON and reports invalid syntax", () => {
    expect(inspectFile(file("data.json", '{"ok": true}')).some(item => item.severity === "error")).toBe(false);
    expect(inspectFile(file("data.json", '{"ok": }')).some(item => item.message.startsWith("Invalid JSON"))).toBe(true);
  });

  it("flags dynamic code execution patterns", () => {
    expect(inspectFile(file("run.js", "eval(input);")).some(item => item.message.includes("Dynamic code"))).toBe(true);
  });

  it("checks useful HTML accessibility and safety basics", () => {
    const html = '<!doctype html><html><head><title>Demo</title><meta name="viewport" content="width=device-width"></head><body><img src="x.png"><a target="_blank" href="/x">Open</a></body></html>';
    const findings = inspectFile(file("index.html", html));
    expect(findings.some(item => item.message.includes("alt attribute"))).toBe(true);
    expect(findings.some(item => item.message.includes("noopener"))).toBe(true);
  });

  it("detects duplicate HTML ids", () => {
    const findings = inspectFile(file("index.html", '<div id="same"></div>\n<span id="same"></span>'));
    expect(findings.some(item => item.message.includes("Duplicate HTML id") && item.line === 2)).toBe(true);
  });
});
