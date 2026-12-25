import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export const BUNDLED_STORAGE_ROOT = path.resolve(
  process.cwd(),
  "storage",
  "uploads",
);
export const STORAGE_ROOT =
  process.env.VERCEL === "1" ? "/tmp/cphl-uploads" : BUNDLED_STORAGE_ROOT;
export const MAX_DOCUMENT_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB for documents/handouts/CSV
export const MAX_UPLOAD_BYTES = MAX_DOCUMENT_UPLOAD_BYTES;
export const MAX_VIDEO_UPLOAD_BYTES = 45 * 1024 * 1024; // 45 MB for direct Supabase Storage videos
const UPLOAD_TICKET_TTL_MS = 15 * 60 * 1000; // 15 minutes

const VIDEO_EXTENSIONS = new Set([".mp4", ".webm", ".mov"]);

const ALLOWED_EXTENSIONS = new Set([
  ".mp4",
  ".webm",
  ".mov",
  ".pdf",
  ".docx",
  ".xlsx",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".txt",
  ".csv",
  ".json",
]);

const ALLOWED_MIME_BY_EXT: Record<string, string[]> = {
  ".mp4": ["video/mp4", "application/mp4", "application/octet-stream"],
  ".webm": ["video/webm", "audio/webm", "application/octet-stream"],
  ".mov": ["video/quicktime", "video/mp4", "application/octet-stream"],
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
  ".json": ["application/json", "text/plain", "application/octet-stream"],
};

export function maxBytesForExtension(ext: string): number {
  return VIDEO_EXTENSIONS.has(ext.toLowerCase())
    ? MAX_VIDEO_UPLOAD_BYTES
    : MAX_DOCUMENT_UPLOAD_BYTES;
}

export interface ValidatedUpload {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
}

export interface UploadTicketPayload {
  storageKey: string;
  userId: string;
  originalName: string;
  mimeType: string;
  declaredBytes: number;
  exp: number;
}

export type DirectUploadAuthorization =
  | {
      mode: "supabase-direct";
      storageKey: string;
      signedUploadUrl: string;
      uploadTicket: string;
      mimeType: string;
    }
  | {
      mode: "multipart";
    };

export class UploadValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function getSupabaseStorageConfig(): {
  url: string;
  serviceRoleKey: string;
  bucket: string;
} | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || "cphl-documents").trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey, bucket };
}

export function isSupabaseStorageConfigured(): boolean {
  return getSupabaseStorageConfig() !== null;
}

function getTicketSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET is required in production.");
    }
    return "cphl-dev-fallback-secret-do-not-use-in-prod-2026";
  }
  return secret;
}

export function signUploadTicket(payload: UploadTicketPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url",
  );
  const sig = crypto
    .createHmac("sha256", getTicketSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyUploadTicket(
  ticket: string,
  expectedUserId: string,
): UploadTicketPayload {
  const parts = ticket.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new UploadValidationError("Invalid upload authorization ticket.");
  }
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getTicketSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    throw new UploadValidationError("Upload authorization signature mismatch.");
  }

  let payload: UploadTicketPayload;
  try {
    payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8"),
    ) as UploadTicketPayload;
  } catch {
    throw new UploadValidationError("Malformed upload authorization payload.");
  }

  if (!payload.exp || Date.now() > payload.exp) {
    throw new UploadValidationError(
      "Upload authorization ticket has expired. Please retry the upload.",
    );
  }
  if (payload.userId !== expectedUserId) {
    throw new UploadValidationError(
      "Upload ticket does not belong to the current session.",
      403,
    );
  }
  return payload;
}

export function checkMagicBytes(ext: string, buffer: Buffer): boolean {
  if (buffer.length < 4) {
    return ext === ".txt" || ext === ".csv" || ext === ".json";
  }
  const hex4 = buffer.subarray(0, 4).toString("hex");
  switch (ext) {
    case ".mp4":
    case ".mov": {
      if (buffer.length < 12) return false;
      const box = buffer.subarray(4, 8).toString("ascii");
      return ["ftyp", "moov", "mdat", "wide", "free", "skip"].includes(box);
    }
    case ".webm":
      return hex4 === "1a45dfa3";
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
    case ".json":
      // Reject binary executables
      return !buffer.subarray(0, Math.min(256, buffer.length)).includes(0x00);
    default:
      return false;
  }
}

export function sanitizeOriginalName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 140) || "media";
}

export function validateUploadMetadata(input: {
  fileName: string;
  mimeType?: string;
  sizeBytes: number;
}): { originalName: string; ext: string; resolvedMimeType: string } {
  if (
    !input.fileName ||
    !Number.isFinite(input.sizeBytes) ||
    input.sizeBytes <= 0
  ) {
    throw new UploadValidationError("No file provided or file is empty.");
  }

  const originalName = sanitizeOriginalName(input.fileName);
  const ext = path.extname(originalName).toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new UploadValidationError(
      `Unsupported file format (${ext || "unknown"}). Allowed: MP4, WEBM, MOV, PDF, DOCX, XLSX, PNG, JPG, WEBP, TXT, CSV, JSON.`,
    );
  }

  const limitBytes = maxBytesForExtension(ext);
  const limitMb = Math.round(limitBytes / (1024 * 1024));
  if (input.sizeBytes > limitBytes) {
    throw new UploadValidationError(
      `File exceeds the maximum allowed size of ${limitMb} MB.`,
      413,
    );
  }

  const allowedMimes = ALLOWED_MIME_BY_EXT[ext] ?? [];
  const declaredMime = (input.mimeType || "").trim().toLowerCase();
  if (
    declaredMime &&
    allowedMimes.length > 0 &&
    !allowedMimes.includes(declaredMime)
  ) {
    throw new UploadValidationError(
      `MIME type mismatch (${declaredMime}) for extension ${ext}.`,
    );
  }

  return {
    originalName,
    ext,
    resolvedMimeType:
      declaredMime === "application/octet-stream" && allowedMimes[0]
        ? allowedMimes[0]
        : declaredMime || allowedMimes[0] || "application/octet-stream",
  };
}

async function putSupabaseObject(
  storageKey: string,
  buffer: Buffer,
  mimeType: string,
  upsert = false,
): Promise<void> {
  const cfg = getSupabaseStorageConfig();
  if (!cfg) {
    throw new Error("Supabase Storage is not configured.");
  }
  const safeKey = path.basename(storageKey);
  const res = await fetch(
    `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${encodeURIComponent(safeKey)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.serviceRoleKey}`,
        apikey: cfg.serviceRoleKey,
        "Content-Type": mimeType,
        "x-upsert": upsert ? "true" : "false",
      },
      body: new Uint8Array(buffer),
    },
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new UploadValidationError(
      `Private storage upload failed (${res.status}). ${detail}`.trim(),
      502,
    );
  }
}

async function getSupabaseObject(storageKey: string): Promise<Buffer | null> {
  const cfg = getSupabaseStorageConfig();
  if (!cfg) return null;
  const safeKey = path.basename(storageKey);
  const res = await fetch(
    `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${encodeURIComponent(safeKey)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.serviceRoleKey}`,
        apikey: cfg.serviceRoleKey,
      },
      cache: "no-store",
    },
  );
  if (res.status === 400 || res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new UploadValidationError(
      `Unable to read private storage object (${res.status}).`,
      502,
    );
  }
  return Buffer.from(await res.arrayBuffer());
}

export async function deleteStoredFile(storageKey: string): Promise<void> {
  const safeKey = path.basename(storageKey);
  const cfg = getSupabaseStorageConfig();
  if (cfg) {
    await fetch(
      `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${encodeURIComponent(safeKey)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
          apikey: cfg.serviceRoleKey,
        },
      },
    ).catch(() => {});
  }
}

export async function authorizeDirectUpload(input: {
  fileName: string;
  mimeType?: string;
  sizeBytes: number;
  userId: string;
}): Promise<DirectUploadAuthorization> {
  const { originalName, ext, resolvedMimeType } = validateUploadMetadata(input);
  const cfg = getSupabaseStorageConfig();
  if (!cfg) {
    return { mode: "multipart" };
  }

  const storageKey = `${crypto.randomUUID()}${ext}`;
  const res = await fetch(
    `${cfg.url}/storage/v1/object/upload/sign/${encodeURIComponent(cfg.bucket)}/${encodeURIComponent(storageKey)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.serviceRoleKey}`,
        apikey: cfg.serviceRoleKey,
        "Content-Type": "application/json",
      },
      body: "{}",
    },
  );

  if (!res.ok) {
    throw new UploadValidationError(
      "Could not authorize direct private storage upload.",
      502,
    );
  }

  const signed = (await res.json()) as { url?: string };
  if (!signed.url) {
    throw new UploadValidationError(
      "Invalid signed upload response from storage.",
      502,
    );
  }

  const uploadTicket = signUploadTicket({
    storageKey,
    userId: input.userId,
    originalName,
    mimeType: resolvedMimeType,
    declaredBytes: input.sizeBytes,
    exp: Date.now() + UPLOAD_TICKET_TTL_MS,
  });

  return {
    mode: "supabase-direct",
    storageKey,
    signedUploadUrl: `${cfg.url}/storage/v1${signed.url}`,
    uploadTicket,
    mimeType: resolvedMimeType,
  };
}

export async function finalizeDirectUpload(
  uploadTicket: string,
  userId: string,
): Promise<ValidatedUpload> {
  const ticket = verifyUploadTicket(uploadTicket, userId);
  const safeKey = path.basename(ticket.storageKey);
  const ext = path.extname(safeKey).toLowerCase();

  const buffer = await getSupabaseObject(safeKey);
  if (!buffer || buffer.length === 0) {
    await deleteStoredFile(safeKey);
    throw new UploadValidationError(
      "Uploaded file was not found in private storage or is empty.",
    );
  }

  const limitBytes = maxBytesForExtension(ext);
  const limitMb = Math.round(limitBytes / (1024 * 1024));
  if (buffer.length > limitBytes) {
    await deleteStoredFile(safeKey);
    throw new UploadValidationError(
      `Uploaded file exceeds the maximum allowed size of ${limitMb} MB.`,
      413,
    );
  }

  if (!ALLOWED_EXTENSIONS.has(ext) || !checkMagicBytes(ext, buffer)) {
    await deleteStoredFile(safeKey);
    throw new UploadValidationError(
      "File signature does not match the declared file type.",
    );
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  return {
    storageKey: safeKey,
    originalName: ticket.originalName,
    mimeType: ticket.mimeType,
    sizeBytes: buffer.length,
    sha256,
  };
}

export async function validateAndSaveUpload(
  file: File,
): Promise<ValidatedUpload> {
  if (!file || file.size === 0) {
    throw new UploadValidationError("No file provided or file is empty.");
  }

  const { originalName, ext, resolvedMimeType } = validateUploadMetadata({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
  });

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!checkMagicBytes(ext, buffer)) {
    throw new UploadValidationError(
      "File signature does not match the declared file type.",
    );
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const storageKey = `${crypto.randomUUID()}${ext}`;

  if (isSupabaseStorageConfigured()) {
    await putSupabaseObject(storageKey, buffer, resolvedMimeType, false);
  } else {
    await fs.mkdir(STORAGE_ROOT, { recursive: true });
    const destination = path.join(STORAGE_ROOT, storageKey);
    await fs.writeFile(destination, buffer);
  }

  return {
    storageKey,
    originalName,
    mimeType: resolvedMimeType,
    sizeBytes: buffer.length,
    sha256,
  };
}

export async function readStoredFile(storageKey: string): Promise<Buffer> {
  const safeKey = path.basename(storageKey);

  if (isSupabaseStorageConfigured()) {
    const remote = await getSupabaseObject(safeKey);
    if (remote) return remote;
  }

  const candidates = [
    {
      root: STORAGE_ROOT,
      filePath: path.resolve(path.join(STORAGE_ROOT, safeKey)),
    },
    {
      root: BUNDLED_STORAGE_ROOT,
      filePath: path.resolve(path.join(BUNDLED_STORAGE_ROOT, safeKey)),
    },
  ];
  for (const c of candidates) {
    if (
      !c.filePath.startsWith(path.resolve(/* turbopackIgnore: true */ c.root))
    )
      continue;
    try {
      return await fs.readFile(/* turbopackIgnore: true */ c.filePath);
    } catch {
      // try next location
    }
  }
  throw new UploadValidationError("Stored file not found.", 404);
}

export async function uploadBaselineObject(
  storageKey: string,
  buffer: Buffer,
  mimeType = "text/plain",
): Promise<void> {
  await putSupabaseObject(storageKey, buffer, mimeType, true);
}
