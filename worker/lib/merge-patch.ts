export const mergePatchMediaType = "application/merge-patch+json";

export function mergePatchTarget() {
  return {
    title: "HTTPBin",
    author: { name: "demo", active: true },
    tags: ["http", "test"],
    obsolete: true,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function patchDepthValid(value: unknown, depth = 0): boolean {
  if (depth > 64) return false;
  if (Array.isArray(value)) return value.every((item) => patchDepthValid(item, depth + 1));
  return !isObject(value) || Object.values(value).every((item) => patchDepthValid(item, depth + 1));
}

// RFC 7396 Section 2. Call only with a depth-validated JSON patch.
export function mergePatch(target: unknown, patch: unknown): unknown {
  if (!isObject(patch)) return patch;
  // Null-prototype dictionaries make __proto__ and constructor ordinary JSON keys.
  const result: Record<string, unknown> = Object.assign(
    Object.create(null),
    isObject(target) ? target : {},
  );
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete result[key];
    else result[key] = mergePatch(result[key], value);
  }
  return result;
}
