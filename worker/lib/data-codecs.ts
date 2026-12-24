import { encoder, MAX_BYTES } from "./http";
import { base64, fromBase64, concat } from "./bhttp";

export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("Expected object");
  return value as Record<string, unknown>;
}
function unicode(value: string): string {
  encodeURIComponent(value); // Reject unpaired UTF-16 surrogates.
  return value;
}
// Bounded I-JSON reader. Detect duplicate names before JS can overwrite them.
export function parseStrictJson(text: string): unknown {
  let pos = 0;
  const token =
    /"(?:[^"\\]|\\.)*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\],:]/y;
  const whitespace = () => {
    while (pos < text.length && " \t\r\n".includes(text[pos]!)) pos++;
  };
  function next(): string {
    whitespace();
    token.lastIndex = pos;
    const match = token.exec(text);
    if (!match) throw Error("Invalid JSON token");
    pos = token.lastIndex;
    return match[0];
  }
  function value(first: string, depth: number): unknown {
    if (depth > 64) throw Error("JSON nesting exceeds 64");
    if (first === "{") {
      const result: Record<string, unknown> = Object.create(null);
      let key = next();
      if (key === "}") return result;
      for (;;) {
        if (!key.startsWith('"')) throw Error("Expected property name");
        const name = unicode(JSON.parse(key) as string);
        if (Object.hasOwn(result, name) || next() !== ":")
          throw Error("Duplicate property or invalid colon");
        result[name] = value(next(), depth + 1);
        const separator = next();
        if (separator === "}") return result;
        if (separator !== ",") throw Error("Expected comma");
        key = next();
      }
    }
    if (first === "[") {
      const result: unknown[] = [];
      let item = next();
      if (item === "]") return result;
      for (;;) {
        result.push(value(item, depth + 1));
        const separator = next();
        if (separator === "]") return result;
        if (separator !== ",") throw Error("Expected comma");
        item = next();
      }
    }
    const parsed: unknown = JSON.parse(first);
    if (typeof parsed === "string") return unicode(parsed);
    if (typeof parsed === "number" && !Number.isFinite(parsed)) throw Error("Nonfinite number");
    return parsed;
  }
  const result = value(next(), 0);
  whitespace();
  if (pos !== text.length) throw Error("Trailing JSON");
  return result;
}
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (value !== null && typeof value === "object") {
    const obj = object(value);
    return (
      "{" +
      Object.keys(obj)
        .sort()
        .map((key) => JSON.stringify(key) + ":" + canonicalJson(obj[key]))
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(value);
}

export function base64url(bytes: Uint8Array): string {
  return base64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function unbase64url(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) throw Error("Invalid base64url");
  const raw = text.replace(/-/g, "+").replace(/_/g, "/");
  return fromBase64(raw.padEnd(Math.ceil(raw.length / 4) * 4, "="));
}
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32(bytes: Uint8Array): string {
  let buffer = 0,
    bits = 0,
    result = "";
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      result += alphabet[(buffer >>> bits) & 31];
    }
  }
  if (bits) result += alphabet[(buffer << (5 - bits)) & 31];
  return result.padEnd(Math.ceil(result.length / 8) * 8, "=");
}
export function unbase32(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Z2-7]*={0,6}$/.test(text) || text.length % 8 !== 0) throw Error("Invalid base32");
  let buffer = 0,
    bits = 0,
    offset = 0;
  const data = text.replace(/=+$/, ""),
    result = new Uint8Array(Math.floor((data.length * 5) / 8));
  for (const char of data) {
    buffer = (buffer << 5) | alphabet.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      result[offset++] = (buffer >>> bits) & 255;
    }
  }
  if (base32(result) !== text) throw Error("Noncanonical base32");
  return result;
}

// RFC 8949 definite-length JSON-compatible subset, not deterministic CBOR.
function head(major: number, n: number): Uint8Array {
  if (n < 24) return Uint8Array.of(major * 32 + n);
  const width = n <= 255 ? 1 : n <= 65535 ? 2 : n <= 4294967295 ? 4 : 8;
  const out = new Uint8Array(width + 1);
  out[0] = major * 32 + { 1: 24, 2: 25, 4: 26, 8: 27 }[width]!;
  let x = BigInt(n);
  for (let i = width; i > 0; i--) {
    out[i] = Number(x & 255n);
    x >>= 8n;
  }
  return out;
}
export function encodeCbor(value: unknown): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array[] = [];
  let size = 0;
  function push(bytes: Uint8Array) {
    size += bytes.length;
    if (size > MAX_BYTES) throw Error("CBOR output exceeds 1 MiB");
    parts.push(bytes);
  }
  function write(item: unknown, depth: number) {
    if (depth > 64) throw Error("CBOR depth");
    if (item === null) push(Uint8Array.of(246));
    else if (typeof item === "boolean") push(Uint8Array.of(item ? 245 : 244));
    else if (typeof item === "number" && Number.isFinite(item)) {
      if (Number.isSafeInteger(item) && !Object.is(item, -0))
        push(head(item >= 0 ? 0 : 1, item >= 0 ? item : -1 - item));
      else {
        const bytes = new Uint8Array(9);
        bytes[0] = 251;
        new DataView(bytes.buffer).setFloat64(1, item);
        push(bytes);
      }
    } else if (typeof item === "string") {
      const bytes = encoder.encode(unicode(item));
      push(head(3, bytes.length));
      push(bytes);
    } else if (Array.isArray(item)) {
      push(head(4, item.length));
      for (const child of item) write(child, depth + 1);
    } else {
      const entries = Object.entries(object(item));
      push(head(5, entries.length));
      for (const [key, child] of entries) {
        write(key, depth + 1);
        write(child, depth + 1);
      }
    }
  }
  write(value, 0);
  return concat(parts);
}
function decodeCborValues(bytes: Uint8Array, sequence: boolean): unknown[] {
  let pos = 0;
  const take = (n: number) => {
    if (!Number.isSafeInteger(n) || n < 0 || n > bytes.length - pos) throw Error("Truncated CBOR");
    const part = bytes.subarray(pos, pos + n);
    pos += n;
    return part;
  };
  const byte = () => take(1)[0]!;
  function length(ai: number): number {
    if (ai < 24) return ai;
    if (ai > 27) throw Error("Indefinite or reserved length");
    let n = 0n;
    for (const b of take(1 << (ai - 24))) n = n * 256n + BigInt(b);
    if (n > BigInt(Number.MAX_SAFE_INTEGER)) throw Error("Integer exceeds JSON precision");
    return Number(n);
  }
  function read(depth: number): unknown {
    if (depth > 64) throw Error("CBOR depth");
    const initial = byte(),
      major = initial >>> 5,
      ai = initial & 31;
    if (major === 7) {
      if (ai === 20 || ai === 21) return ai === 21;
      if (ai === 22) return null;
      let n: number;
      if (ai === 25) {
        const h = byte() * 256 + byte(),
          exp = (h >>> 10) & 31,
          m = h & 1023;
        n =
          (h & 32768 ? -1 : 1) *
          (exp === 0 ? m * 2 ** -24 : exp === 31 ? NaN : (1 + m / 1024) * 2 ** (exp - 15));
      } else if (ai === 26 || ai === 27) {
        const b = take(ai === 26 ? 4 : 8),
          view = new DataView(b.buffer, b.byteOffset, b.byteLength);
        n = ai === 26 ? view.getFloat32(0) : view.getFloat64(0);
      } else throw Error("Unsupported simple value");
      if (!Number.isFinite(n)) throw Error("Nonfinite float");
      return n;
    }
    if (major === 2 || major === 6) throw Error("Byte strings and tags excluded");
    const n = length(ai);
    if (major === 0) return n;
    if (major === 1) {
      if (n === Number.MAX_SAFE_INTEGER) throw Error("Integer exceeds JSON precision");
      return -1 - n;
    }
    if (major === 3)
      return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(take(n));
    if (n > bytes.length - pos) throw Error("Invalid container length");
    if (major === 4) {
      const arr: unknown[] = [];
      for (let i = 0; i < n; i++) arr.push(read(depth + 1));
      return arr;
    }
    if (major === 5) {
      const obj: Record<string, unknown> = Object.create(null);
      for (let i = 0; i < n; i++) {
        const key = read(depth + 1);
        if (typeof key !== "string" || Object.hasOwn(obj, key)) throw Error("Invalid map key");
        obj[key] = read(depth + 1);
      }
      return obj;
    }
    throw Error("Unsupported CBOR");
  }
  if (!sequence) {
    const result = read(0);
    if (pos !== bytes.length) throw Error("Trailing CBOR data");
    return [result];
  }
  const records: unknown[] = [];
  while (pos < bytes.length) {
    if (records.length >= 100) throw Error("Too many CBOR sequence items");
    records.push(read(0));
  }
  return records;
}
export function decodeCbor(bytes: Uint8Array): unknown {
  return decodeCborValues(bytes, false)[0];
}
export function decodeCborSequence(bytes: Uint8Array): unknown[] {
  return decodeCborValues(bytes, true);
}

// RFC 6570 string scalar/list/map expansion profile with prefix and explode.
const operators: Record<string, [string, string, boolean, string, boolean]> = {
  "": ["", ",", false, "", false],
  "+": ["", ",", false, "", true],
  "#": ["#", ",", false, "", true],
  ".": [".", ".", false, "", false],
  "/": ["/", "/", false, "", false],
  ";": [";", ";", true, "", false],
  "?": ["?", "&", true, "=", false],
  "&": ["&", "&", true, "=", false],
};
function uriEncode(value: string, reserved = false): string {
  unicode(value);
  return Array.from(value)
    .map((char) => {
      if (/^[A-Za-z0-9._~-]$/.test(char) || (reserved && ":/?#[]@!$&'()*+,;=".includes(char)))
        return char;
      return Array.from(
        encoder.encode(char),
        (b) => "%" + b.toString(16).toUpperCase().padStart(2, "0"),
      ).join("");
    })
    .join("");
}
export function expandTemplate(input: unknown): string {
  const { template, variables } = object(input),
    vars = object(variables);
  if (typeof template !== "string" || template.length > 8192) throw Error("Invalid template");
  let output = "",
    pos = 0;
  for (const match of template.matchAll(/\{([^{}]+)\}/g)) {
    const literal = template.slice(pos, match.index);
    if (/[{}]/.test(literal)) throw Error("Invalid template braces");
    output += literal;
    const expression = match[1]!,
      op = Object.hasOwn(operators, expression[0]!) ? expression[0]! : "";
    const [prefix, sep, named, empty, reserved] = operators[op]!;
    const parts: string[] = [];
    let partLength = 0;
    function addPart(part: string) {
      partLength += part.length + (parts.length ? sep.length : 0);
      if (output.length + prefix.length + partLength > 65536 || parts.length >= 65536)
        throw Error("Expansion too long");
      parts.push(part);
    }
    for (const spec of expression.slice(op.length).split(",")) {
      const variable =
        /^((?:[A-Za-z0-9_]|%[0-9A-Fa-f]{2})+(?:\.(?:[A-Za-z0-9_]|%[0-9A-Fa-f]{2})+)*)(?::([1-9]\d{0,3})|(\*))?$/.exec(
          spec,
        );
      if (!variable) throw Error("Unsupported variable syntax");
      const name = variable[1]!;
      if (!Object.hasOwn(vars, name) || vars[name] === null) continue;
      const value = vars[name];
      const encode = (text: string) => {
        if (text.length > 65536) throw Error("Variable too long");
        return reserved
          ? text
              .split(/(%[0-9a-fA-F]{2})/)
              .map((part) => (/^%[0-9a-fA-F]{2}$/.test(part) ? part : uriEncode(part, true)))
              .join("")
          : uriEncode(text);
      };
      const namedPart = (key: string, text: string) => key + (text ? "=" + text : empty);
      if (typeof value === "string") {
        const text = variable[2] ? Array.from(value).slice(0, Number(variable[2])).join("") : value;
        const encoded = encode(text);
        addPart(named ? namedPart(name, encoded) : encoded);
      } else {
        if (variable[2]) throw Error("Prefix modifier requires a scalar");
        const explode = variable[3] === "*";
        if (Array.isArray(value)) {
          if (!value.length) continue;
          if (value.length > 4096) throw Error("Too many list members");
          const items = value.map((item) => {
            if (typeof item !== "string") throw Error("Expected string list");
            return encode(item);
          });
          if (explode) {
            for (const item of items) addPart(named ? namedPart(name, item) : item);
          } else {
            const text = items.join(",");
            addPart(named ? namedPart(name, text) : text);
          }
        } else {
          const entries = Object.entries(object(value));
          if (!entries.length) continue;
          if (entries.length > 4096) throw Error("Too many map members");
          const encoded = entries.map(([key, item]) => {
            if (typeof item !== "string") throw Error("Expected string map");
            return [encode(key), encode(item)] as const;
          });
          if (explode) {
            for (const [key, item] of encoded)
              addPart(named ? namedPart(key, item) : key + "=" + item);
          } else {
            const text = encoded.flat().join(",");
            addPart(named ? namedPart(name, text) : text);
          }
        }
      }
    }
    if (parts.length) output += prefix + parts.join(sep);
    pos = match.index! + match[0].length;
    if (output.length > 65536) throw Error("Expansion too long");
  }
  const tail = template.slice(pos);
  if (/[{}]/.test(tail) || output.length + tail.length > 65536) throw Error("Invalid template");
  return output + tail;
}
