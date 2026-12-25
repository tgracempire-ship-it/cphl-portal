import { describe, expect, it, vi } from "vitest";
import {
  checkMagicBytes,
  MAX_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  signUploadTicket,
  validateUploadMetadata,
  verifyUploadTicket,
} from "../../backend/src/lib/storage";
import {
  fetchBackendWithColdStart,
  isIdempotentMethod,
} from "../../frontend/src/lib/backend-fetch";

describe("Direct upload metadata & magic-byte validation (Videos & Handouts)", () => {
  it("accepts training videos up to 45 MB and handouts up to 15 MB while rejecting oversized or executable files", () => {
    const videoOk = validateUploadMetadata({
      fileName: "Biosafety-6Wk-Module.mp4",
      mimeType: "video/mp4",
      sizeBytes: MAX_VIDEO_UPLOAD_BYTES,
    });
    expect(videoOk.ext).toBe(".mp4");
    expect(videoOk.resolvedMimeType).toBe("video/mp4");

    expect(() =>
      validateUploadMetadata({
        fileName: "Oversized.mp4",
        mimeType: "video/mp4",
        sizeBytes: MAX_VIDEO_UPLOAD_BYTES + 1,
      }),
    ).toThrow(/45 MB/);

    const pdfOk = validateUploadMetadata({
      fileName: "Handout.pdf",
      mimeType: "application/pdf",
      sizeBytes: MAX_UPLOAD_BYTES,
    });
    expect(pdfOk.ext).toBe(".pdf");

    expect(() =>
      validateUploadMetadata({
        fileName: "TooLarge.pdf",
        mimeType: "application/pdf",
        sizeBytes: MAX_UPLOAD_BYTES + 1,
      }),
    ).toThrow(/15 MB/);

    expect(() =>
      validateUploadMetadata({
        fileName: "payload.exe",
        mimeType: "application/octet-stream",
        sizeBytes: 1024,
      }),
    ).toThrow(/Unsupported file format/);
  });

  it("verifies MP4, WEBM, PDF, PNG, and CSV magic bytes and blocks spoofed executables", () => {
    const validMp4 = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
    ]);
    expect(checkMagicBytes(".mp4", validMp4)).toBe(true);
    expect(checkMagicBytes(".mp4", Buffer.from("MZ\x90\x00not_a_video_file"))).toBe(
      false,
    );

    const validWebm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]);
    expect(checkMagicBytes(".webm", validWebm)).toBe(true);

    expect(checkMagicBytes(".pdf", Buffer.from("%PDF-1.7\nhello"))).toBe(true);
    expect(checkMagicBytes(".pdf", Buffer.from("MZ\x90\x00executable"))).toBe(
      false,
    );
    expect(
      checkMagicBytes(
        ".png",
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
      ),
    ).toBe(true);
    expect(checkMagicBytes(".csv", Buffer.from("prompt,opt1,opt2,1\n"))).toBe(
      true,
    );
    expect(checkMagicBytes(".txt", Buffer.from([0x4d, 0x5a, 0x00, 0x01]))).toBe(
      false,
    );
  });

  it("binds HMAC upload tickets to the authorizing user and enforces expiry", () => {
    const ticket = signUploadTicket({
      storageKey: "123e4567-e89b-12d3-a456-426614174000.mp4",
      userId: "user-safety-lead",
      originalName: "Drill.mp4",
      mimeType: "video/mp4",
      declaredBytes: 1_048_576,
      exp: Date.now() + 60_000,
    });

    const verified = verifyUploadTicket(ticket, "user-safety-lead");
    expect(verified.originalName).toBe("Drill.mp4");

    expect(() => verifyUploadTicket(ticket, "user-other")).toThrow(
      /does not belong/,
    );
    expect(() =>
      verifyUploadTicket(`${ticket}tampered`, "user-safety-lead"),
    ).toThrow(/signature mismatch/);

    const expired = signUploadTicket({
      storageKey: "expired.mp4",
      userId: "user-safety-lead",
      originalName: "Drill.mp4",
      mimeType: "video/mp4",
      declaredBytes: 100,
      exp: Date.now() - 1_000,
    });
    expect(() => verifyUploadTicket(expired, "user-safety-lead")).toThrow(
      /expired/,
    );
  });
});

describe("Render Free cold-start retry policy", () => {
  it("retries GET/HEAD once on transient 502/503/504 or network cold-start errors", async () => {
    expect(isIdempotentMethod("GET")).toBe(true);
    expect(isIdempotentMethod("HEAD")).toBe(true);
    expect(isIdempotentMethod("POST")).toBe(false);

    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("Waking up", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "ok" }), { status: 200 }),
      );

    const res = await fetchBackendWithColdStart(
      "https://cphl-backend.onrender.com/api/health",
      { method: "GET" },
      { fetchImpl: mockFetch, retryDelayMs: 1 },
    );

    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("never automatically retries POST/PUT/PATCH/DELETE mutations", async () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const mockFetch = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(new Response("Gateway timeout", { status: 504 }));

      const res = await fetchBackendWithColdStart(
        "https://cphl-backend.onrender.com/api/training/courses",
        { method },
        { fetchImpl: mockFetch, retryDelayMs: 1 },
      );

      expect(res.status).toBe(504);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    }

    const throwingFetch = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error("Socket timeout"));

    await expect(
      fetchBackendWithColdStart(
        "https://cphl-backend.onrender.com/api/training/courses",
        { method: "POST" },
        { fetchImpl: throwingFetch, retryDelayMs: 1 },
      ),
    ).rejects.toThrow(/Socket timeout/);
    expect(throwingFetch).toHaveBeenCalledTimes(1);
  });
});
