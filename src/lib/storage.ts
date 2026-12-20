import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export const BUNDLED_STORAGE_ROOT = path.resolve(process.cwd(), "storage", "uploads");
export const STORAGE_ROOT =
  process.env.VERCEL === "1" ? "/tmp/cphl-uploads" : BUNDLED_STORAGE_ROOT;
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".docx",
  ".xlsx",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".txt",
  ".csv",
]);

const ALLOWED_MIME_BY_EXT: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
    "application/octet-stream",
  ],
  ".xlsx": [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/zip",
    "application/octet-stream",
  ],
  ".png": ["image/png"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".webp": ["image/webp"],
  ".txt": ["text/plain", "application/octet-stream"],
  ".csv": ["text/csv", "text/plain", "application/vnd.ms-excel"],
};

export interface ValidatedUpload {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
}

export class UploadValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function checkMagicBytes(ext: string, buffer: Buffer): boolean {
  if (buffer.length < 4) {
    return ext === ".txt" || ext === ".csv";
  }
  const hex4 = buffer.subarray(0, 4).toString("hex");
  switch (ext) {
    case ".pdf":
      return buffer.subarray(0, 4).toString("ascii") === "%PDF";
    case ".docx":
    case ".xlsx":
      return hex4 === "504b0304" || hex4 === "504b0506" || hex4 === "504b0708";
    case ".png":
      return (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
      );
    case ".jpg":
    case ".jpeg":
      return hex4.startsWith("ffd8ff");
    case ".webp":
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case ".txt":
    case ".csv":
      // Reject obvious binary executables
      return !buffer.subarray(0, Math.min(256, buffer.length)).includes(0x00);
    default:
      return false;
  }
}

export function sanitizeOriginalName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 140) || "document";
}

export async function validateAndSaveUpload(
  file: File
): Promise<ValidatedUpload> {
  if (!file || file.size === 0) {
    throw new UploadValidationError("No file provided or file is empty.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadValidationError(
      "File exceeds the maximum allowed size of 15 MB.",
      413
    );
  }

  const originalName = sanitizeOriginalName(file.name);
  const ext = path.extname(originalName).toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new UploadValidationError(
      `Unsupported file format (${ext || "unknown"}). Allowed: PDF, DOCX, XLSX, PNG, JPG, WEBP, TXT, CSV.`
    );
  }

  const allowedMimes = ALLOWED_MIME_BY_EXT[ext] ?? [];
  if (file.type && allowedMimes.length > 0 && !allowedMimes.includes(file.type)) {
    throw new UploadValidationError(
      `MIME type mismatch (${file.type}) for extension ${ext}.`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!checkMagicBytes(ext, buffer)) {
    throw new UploadValidationError(
      "File signature does not match the declared file type."
    );
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const storageKey = `${crypto.randomUUID()}${ext}`;
  await fs.mkdir(STORAGE_ROOT, { recursive: true });
  const destination = path.join(STORAGE_ROOT, storageKey);
  await fs.writeFile(destination, buffer);

  return {
    storageKey,
    originalName,
    mimeType: file.type || allowedMimes[0] || "application/octet-stream",
    sizeBytes: buffer.length,
    sha256,
  };
}

export async function readStoredFile(storageKey: string): Promise<Buffer> {
  // Guard against path traversal
  const safeKey = path.basename(storageKey);
  const candidates = [
    { root: STORAGE_ROOT, filePath: path.resolve(path.join(STORAGE_ROOT, safeKey)) },
    { root: BUNDLED_STORAGE_ROOT, filePath: path.resolve(path.join(BUNDLED_STORAGE_ROOT, safeKey)) },
  ];
  for (const c of candidates) {
    if (!c.filePath.startsWith(path.resolve(c.root))) continue;
    try {
      return await fs.readFile(c.filePath);
    } catch {
      // try next location
    }
  }
  throw new UploadValidationError("Stored file not found.", 404);
}

export async function writeSeedTextFile(
  fileName: string,
  content: string
): Promise<{ storageKey: string; sizeBytes: number; sha256: string }> {
  await fs.mkdir(STORAGE_ROOT, { recursive: true });
  const buffer = Buffer.from(content, "utf-8");
  const ext = path.extname(fileName).toLowerCase() || ".txt";
  const storageKey = `seed-${path.basename(fileName, ext)}-${crypto.createHash("md5").update(fileName).digest("hex").slice(0, 6)}${ext}`;
  await fs.writeFile(path.join(STORAGE_ROOT, storageKey), buffer);
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  return { storageKey, sizeBytes: buffer.length, sha256 };
}
