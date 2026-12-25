import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canManageUnitTraining,
} from "@/lib/rbac";
import {
  authorizeDirectUpload,
  UploadValidationError,
} from "@/lib/storage";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const body = (await req.json()) as {
      fileName?: string;
      mimeType?: string;
      sizeBytes?: number;
      unit?: string;
      courseId?: string;
    };

    if (body.courseId) {
      const course = await prisma.course.findUnique({
        where: { id: String(body.courseId) },
        select: { unit: true },
      });
      if (!course) {
        return NextResponse.json(
          { error: "Course not found." },
          { status: 404 },
        );
      }
      if (!canManageUnitTraining(user, course.unit)) {
        throw new AuthorizationError(
          `You do not have permission to upload training media for the ${course.unit} unit.`,
        );
      }
    } else {
      const targetUnit = String(
        body.unit || user.unit || "GENERAL",
      ).toUpperCase();
      if (!["QMS", "SAFETY", "GENERAL"].includes(targetUnit)) {
        return NextResponse.json(
          { error: "Invalid unit specified." },
          { status: 400 },
        );
      }
      if (!canManageUnitTraining(user, targetUnit)) {
        throw new AuthorizationError(
          `You do not have permission to upload training media to the ${targetUnit} unit.`,
        );
      }
    }

    const authorization = await authorizeDirectUpload({
      fileName: String(body.fileName || ""),
      mimeType: typeof body.mimeType === "string" ? body.mimeType : undefined,
      sizeBytes: Number(body.sizeBytes ?? 0),
      userId: user.id,
    });

    return NextResponse.json(authorization, {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    if (
      err instanceof AuthorizationError ||
      err instanceof UploadValidationError
    ) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[uploads/authorize POST]", err);
    return NextResponse.json(
      { error: "Failed to authorize training media upload." },
      { status: 500 },
    );
  }
}
