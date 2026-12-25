export function GET() {
  return Response.json({ service: "cphl-backend", health: "/api/health" });
}
