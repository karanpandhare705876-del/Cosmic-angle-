import { isAbsolute, posix } from "node:path";

const MAX_FILES = 30;
const MAX_FILE_CHARS = 80_000;
const MAX_TOTAL_CHARS = 400_000;

export function validateOpenHandsFiles(files) {
  if (!Array.isArray(files) || files.length < 1 || files.length > MAX_FILES) {
    throw new Error("Send between 1 and 30 project files.");
  }
  let total = 0;
  return files.map((file) => {
    const name = String(file?.name || "");
    const content = String(file?.content ?? "");
    if (!name || name.length > 180 || isAbsolute(name) || name.includes("\\\\") || name.includes("\\0") ||
      name.split("/").some((part) => !part || part === "." || part === "..") ||
      /^[a-zA-Z]:/.test(name) || /[\\u0000-\\u001f]/.test(name)) {
      throw new Error("Project contains an unsafe file path.");
    }
    if (content.length > MAX_FILE_CHARS) throw new Error("A project file exceeds the 80 KB limit.");
    total += content.length;
    if (total > MAX_TOTAL_CHARS) throw new Error("Project context exceeds the 400 KB total limit.");
    return { name, content };
  });
}

async function checkedJson(response, label) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof data?.detail === "string" ? data.detail.slice(0, 240) : "";
    throw new Error(detail || label);
  }
  return data;
}

export async function prepareOpenHandsRemoteWorkspace(baseUrl, sessionKey, projectId, files, signal) {
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(projectId)) throw new Error("Invalid project ID.");
  const safeFiles = validateOpenHandsFiles(files);
  const base = String(baseUrl || "").replace(/\\/+$/, "");
  if (!/^https?:\\/\\//i.test(base) || !sessionKey) throw new Error("OpenHands connection is not configured.");
  const headers = { "X-Session-API-Key": sessionKey };
  const homeResponse = await fetch(base + "/api/file/home", { headers, signal });
  const homeData = await checkedJson(homeResponse, "Could not discover the OpenHands workspace home directory.");
  const home = String(homeData?.home || "");
  if (!home || !home.startsWith("/") || home.includes("\\0")) throw new Error("OpenHands returned an invalid home directory.");
  const workspace = posix.join(home, "aether-workspaces", projectId);
  let charactersWritten = 0;
  for (const file of safeFiles) {
    const destination = posix.join(workspace, ...file.name.split("/"));
    if (!destination.startsWith(workspace + "/")) throw new Error("Project file escaped its remote workspace.");
    const form = new FormData();
    form.append("file", new Blob([file.content], { type: "text/plain; charset=utf-8" }), file.name.split("/").pop());
    const uploadUrl = base + "/api/file/upload?path=" + encodeURIComponent(destination);
    const uploadResponse = await fetch(uploadUrl, { method: "POST", headers, body: form, signal });
    await checkedJson(uploadResponse, "OpenHands could not upload a project file.");
    charactersWritten += file.content.length;
  }
  return { workspace, filesWritten: safeFiles.length, charactersWritten };
}
