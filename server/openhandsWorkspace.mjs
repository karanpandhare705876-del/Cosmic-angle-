import { lstat, mkdir, open, realpath } from "node:fs/promises";
import { constants } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";

const MAX_FILES = 30;
const MAX_FILE_CHARS = 80_000;
const MAX_TOTAL_CHARS = 400_000;

function validateFiles(files) {
  if (!Array.isArray(files) || files.length > MAX_FILES) throw new Error("Send between 1 and 30 project files.");
  let total = 0;
  return files.map((file) => {
    const name = String(file?.name || "");
    const content = String(file?.content ?? "");
    if (!name || name.length > 180 || isAbsolute(name) || name.includes("\\") || name.includes("\0") ||
      name.split("/").some((part) => !part || part === "." || part === "..") ||
      /^[a-zA-Z]:/.test(name) || /[\u0000-\u001f]/.test(name)) {
      throw new Error("Project contains an unsafe file path.");
    }
    if (content.length > MAX_FILE_CHARS) throw new Error("A project file exceeds the 80 KB limit.");
    total += content.length;
    if (total > MAX_TOTAL_CHARS) throw new Error("Project context exceeds the 400 KB total limit.");
    return { name, content };
  });
}

async function ensureRealDirectory(path, allowedRoot) {
  await mkdir(path, { recursive: true, mode: 0o700 });
  const info = await lstat(path);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error("Workspace path is not a real directory.");
  const root = resolve(allowedRoot);
  const actual = resolve(path);
  const canonical = await realpath(path);
  if (canonical !== actual) throw new Error("Workspace path contains a symbolic link.");
  const rel = relative(root, actual);
  if (rel.startsWith(".." + sep) || rel === ".." || isAbsolute(rel)) throw new Error("Workspace path escaped its configured root.");
}

export async function syncOpenHandsWorkspace(rootPath, projectId, files) {
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(projectId)) throw new Error("Invalid project ID.");
  const filesToWrite = validateFiles(files);
  if (!filesToWrite.length) throw new Error("Add at least one project file before starting OpenHands.");
  const root = resolve(rootPath);
  await ensureRealDirectory(root, root);
  const workspace = resolve(root, projectId);
  await ensureRealDirectory(workspace, root);
  for (const file of filesToWrite) {
    const target = resolve(workspace, file.name);
    const rel = relative(workspace, target);
    if (!rel || rel.startsWith(".." + sep) || rel === ".." || isAbsolute(rel)) throw new Error("Project file escaped its workspace.");
    const segments = rel.split(sep);
    let current = workspace;
    for (const segment of segments.slice(0, -1)) {
      current = resolve(current, segment);
      await ensureRealDirectory(current, workspace);
    }
    const parent = dirname(target);
    await ensureRealDirectory(parent, workspace);
    try {
      const existing = await lstat(target);
      if (existing.isSymbolicLink() || !existing.isFile()) throw new Error("Workspace file is not a regular file.");
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
    const handle = await open(target, constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW, 0o600);
    try { await handle.writeFile(file.content, "utf8"); } finally { await handle.close(); }
  }
  return { workspace, filesWritten: filesToWrite.length, charactersWritten: filesToWrite.reduce((sum, file) => sum + file.content.length, 0) };
}
