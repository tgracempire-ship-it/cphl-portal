export class ViewFailure extends Error {
  constructor(
    public status: number,
    public destination?: string,
  ) {
    super("View unavailable");
  }
}
export function redirect(destination: string): never {
  throw new ViewFailure(destination === "/login" ? 401 : 403, destination);
}
export function notFound(): never {
  throw new ViewFailure(404);
}
