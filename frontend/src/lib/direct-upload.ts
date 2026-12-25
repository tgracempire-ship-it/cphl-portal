export type PreparedFileUpload =
  | { mode: "direct"; uploadTicket: string }
  | { mode: "multipart"; file: File };

/**
 * Requests a backend-authorized private Supabase Storage signed upload URL so
 * training videos (up to 45 MB) and lesson handouts (up to 15 MB) upload
 * directly from the browser to private storage without passing through Vercel's
 * request-body size limit. Falls back to multipart FormData in local offline mode.
 */
export async function prepareFileUpload(
  file: File,
  scope: { unit?: string; courseId?: string },
): Promise<PreparedFileUpload> {
  const authRes = await fetch("/api/uploads/authorize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      ...scope,
    }),
  });

  const authData = (await authRes.json().catch(() => ({}))) as {
    mode?: string;
    signedUploadUrl?: string;
    uploadTicket?: string;
    mimeType?: string;
    error?: string;
  };

  if (!authRes.ok) {
    throw new Error(authData.error || "File upload authorization failed.");
  }

  if (
    authData.mode === "supabase-direct" &&
    authData.signedUploadUrl &&
    authData.uploadTicket
  ) {
    const putRes = await fetch(authData.signedUploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type":
          authData.mimeType || file.type || "application/octet-stream",
      },
      body: file,
    });

    if (!putRes.ok) {
      throw new Error(
        `Direct upload to private storage failed (${putRes.status}). Please retry.`,
      );
    }

    return { mode: "direct", uploadTicket: authData.uploadTicket };
  }

  return { mode: "multipart", file };
}
