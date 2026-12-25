import { NextResponse } from "next/server";
import { encodeDates } from "@cphl/shared/transport";
import { ViewFailure } from "@/views/errors";
import { load as home } from "@/views/home";
import { load as publications } from "@/views/publications";
import { load as shell } from "@/views/shell";
import { load as dashboard } from "@/views/dashboard";
import { load as training } from "@/views/training";
import { load as course } from "@/views/course";
import { load as studio } from "@/views/studio";
import { load as gradebook } from "@/views/gradebook";
import { load as calendar } from "@/views/calendar";
import { load as notifications } from "@/views/notifications";
import { load as admin } from "@/views/admin";
import { load as audit } from "@/views/audit";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ name: string }> },
) {
  const { name } = await context.params;
  const query = new URL(request.url).searchParams;
  const id = query.get("id") || "";
  const tab = query.get("tab") || undefined;
  const loaders: Record<string, () => Promise<unknown>> = {
    home: () => home(),
    publications: () => publications(),
    shell: () => shell(),
    dashboard: () => dashboard(),
    training: () => training({ searchParams: Promise.resolve({ tab }) }),
    course: () => course({ params: Promise.resolve({ id }) }),
    studio: () => studio(),
    gradebook: () => gradebook(),
    calendar: () => calendar(),
    notifications: () => notifications(),
    admin: () => admin(),
    audit: () => audit(),
  };
  if (!Object.hasOwn(loaders, name))
    return NextResponse.json({ error: "Unknown view" }, { status: 404 });
  if (name === "course" && (!id || id.length > 200))
    return NextResponse.json({ error: "Invalid record ID" }, { status: 400 });
  try {
    return NextResponse.json(encodeDates(await loaders[name]()), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (error instanceof ViewFailure)
      return NextResponse.json(
        { error: "View unavailable", redirect: error.destination },
        {
          status: error.status,
          headers: { "Cache-Control": "private, no-store" },
        },
      );
    console.error("[view]", name, error);
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }
}
