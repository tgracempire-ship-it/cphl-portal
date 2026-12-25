import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { decodeDates } from "@cphl/shared/transport";
import { backendOrigin } from "./backend-origin";
import { fetchBackendWithColdStart } from "./backend-fetch";

export async function backendView<T>(
  name: string,
  parameters: Record<string, string | undefined> = {},
): Promise<T> {
  const url = new URL(
    `/api/views/${encodeURIComponent(name)}`,
    backendOrigin(),
  );
  for (const [key, value] of Object.entries(parameters))
    if (value !== undefined) url.searchParams.set(key, value);
  const jar = await cookies();
  const response = await fetchBackendWithColdStart(url, {
    method: "GET",
    headers: { cookie: jar.toString() },
    cache: "no-store",
    redirect: "manual",
  });
  if (response.status === 401) redirect("/login");
  if (response.status === 404) notFound();
  if (response.status === 403) {
    const body = await response.json();
    const target = body.redirect;
    if (
      typeof target === "string" &&
      target.startsWith("/") &&
      !target.startsWith("//")
    )
      redirect(target);
    throw new Error("Access to this workspace is forbidden");
  }
  if (!response.ok) throw new Error("The backend is temporarily unavailable");
  return decodeDates(await response.json()) as T;
}
