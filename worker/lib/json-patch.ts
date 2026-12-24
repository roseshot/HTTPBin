import { MAX_BYTES, encoder } from "./http";
import { patchDepthValid } from "./merge-patch";

export const jsonPatchMediaType = "application/json-patch+json";
export class PatchError extends Error {
  constructor(
    message: string,
    readonly status = 422,
  ) {
    super(message);
  }
}
type Container = Record<string, unknown> | unknown[];
function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function pointer(value: unknown): string[] {
  if (value === "") return [];
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.length > 8192 ||
    /~(?![01])/.test(value)
  )
    throw new PatchError("Invalid JSON Pointer.", 400);
  const parts = value
    .slice(1)
    .split("/")
    .map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"));
  if (parts.length > 64) throw new PatchError("Pointer depth exceeds 64.");
  return parts;
}
function index(array: unknown[], key: string, add = false) {
  if (add && key === "-") return array.length;
  if (!/^(0|[1-9]\d*)$/.test(key)) throw new PatchError("Invalid array index.");
  const n = Number(key);
  if (!Number.isSafeInteger(n) || n >= array.length + (add ? 1 : 0))
    throw new PatchError("Array index out of bounds.");
  return n;
}
function read(parent: unknown, key: string): unknown {
  if (Array.isArray(parent)) return parent[index(parent, key)];
  if (object(parent) && Object.hasOwn(parent, key)) return parent[key];
  throw new PatchError("Path does not exist.");
}
function get(root: unknown, parts: string[]): unknown {
  return parts.reduce<unknown>((value, key) => read(value, key), root);
}
function parentOf(root: unknown, parts: string[]): Container {
  const parent = get(root, parts.slice(0, -1));
  if (Array.isArray(parent) || object(parent)) return parent;
  throw new PatchError("Path parent is not a container.");
}
function add(root: unknown, parts: string[], value: unknown): unknown {
  if (!parts.length) return value;
  const parent = parentOf(root, parts),
    key = parts.at(-1)!;
  if (Array.isArray(parent)) parent.splice(index(parent, key, true), 0, value);
  else
    Object.defineProperty(parent, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  return root;
}
function remove(root: unknown, parts: string[]): unknown {
  if (!parts.length)
    throw new PatchError("Removing the whole document is not supported by this fixture.");
  const parent = parentOf(root, parts),
    key = parts.at(-1)!;
  if (Array.isArray(parent)) parent.splice(index(parent, key), 1);
  else {
    read(parent, key);
    delete parent[key];
  }
  return root;
}
function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => equal(v, b[i]));
  if (object(a) && object(b))
    return (
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]))
    );
  return false;
}
function clone(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

export function applyJsonPatch(target: unknown, patch: unknown): unknown {
  if (!Array.isArray(patch)) throw new PatchError("Patch must be an array.", 400);
  if (patch.length > 128 || !patchDepthValid(patch))
    throw new PatchError("Use at most 128 operations and 64 levels.");
  let root = clone(target);
  for (const operation of patch) {
    if (!object(operation)) throw new PatchError("Patch operation must be an object.", 400);
    const { op, path, from, value } = operation;
    const parts = pointer(path);
    if (["add", "replace", "test"].includes(String(op)) && !Object.hasOwn(operation, "value"))
      throw new PatchError("Operation requires value.", 400);
    switch (op) {
      case "add":
        root = add(root, parts, value);
        break;
      case "remove":
        root = remove(root, parts);
        break;
      case "replace":
        get(root, parts);
        if (parts.length) root = remove(root, parts);
        root = add(root, parts, value);
        break;
      case "test":
        if (!equal(get(root, parts), value)) throw new PatchError("Test operation failed.", 409);
        break;
      case "copy":
      case "move": {
        const source = pointer(from);
        const original = get(root, source);
        if (op === "move") {
          if (source.length === parts.length && source.every((key, i) => key === parts[i])) break;
          if (source.length < parts.length && source.every((key, i) => key === parts[i]))
            throw new PatchError("Cannot move a value into its descendant.");
          root = remove(root, source);
        }
        root = add(root, parts, op === "copy" ? clone(original) : original);
        break;
      }
      default:
        throw new PatchError("Unknown JSON Patch operation.", 400);
    }
    if (!patchDepthValid(root) || encoder.encode(JSON.stringify(root)).length > MAX_BYTES)
      throw new PatchError("Result exceeds fixture size or nesting limit.", 413);
  }
  return root;
}
