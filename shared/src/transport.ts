/** Explicit date tags avoid changing ordinary strings such as document content. */
export function encodeDates(value: unknown): unknown {
  if (value instanceof Date) return { $cphlDate: value.toISOString() };
  if (Array.isArray(value)) return value.map(encodeDates);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, encodeDates(item)]),
    );
  return value;
}

export function decodeDates(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decodeDates);
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    if (
      Object.keys(object).length === 1 &&
      typeof object.$cphlDate === "string" &&
      !Number.isNaN(Date.parse(object.$cphlDate))
    )
      return new Date(object.$cphlDate);
    return Object.fromEntries(
      Object.entries(object).map(([key, item]) => [key, decodeDates(item)]),
    );
  }
  return value;
}
