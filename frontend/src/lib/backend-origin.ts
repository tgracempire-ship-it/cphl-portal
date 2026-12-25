/** Server-only configuration. Database and signing credentials belong to the backend. */
export function backendOrigin(): string {
  const configured = process.env.BACKEND_URL;
  if (!configured && process.env.NODE_ENV === "production")
    throw new Error("BACKEND_URL must be configured for the frontend");
  const url = new URL(configured || "http://127.0.0.1:4000");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new Error(
      "BACKEND_URL must be a backend origin using HTTPS (HTTP is allowed for local development)",
    );
  return url.origin;
}
