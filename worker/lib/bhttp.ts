import { encoder, MAX_BYTES } from "./http";

export function base64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(text) || text.length % 4 !== 0) throw Error("Invalid base64");
  const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0));
  if (base64(bytes) !== text) throw Error("Noncanonical base64");
  return bytes;
}
export function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}
function integer(value: number): Uint8Array {
  if (value < 64) return Uint8Array.of(value);
  if (value < 16384) return Uint8Array.of(0x40 | (value >>> 8), value & 255);
  return Uint8Array.of(0x80 | (value >>> 24), (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
}
function field(bytes: Uint8Array): Uint8Array { return concat([integer(bytes.length), bytes]); }
function string(value: string): Uint8Array { return field(encoder.encode(value)); }
type Fields = [string, string][];
function fieldSection(fields: Fields): Uint8Array {
  return field(concat(fields.flatMap(([name,value]) => [string(name), string(value)])));
}
// Complete known-length fixtures; no network forwarding or execution.
export function bhttpFixture(kind: "request" | "response", indeterminate = false): Uint8Array<ArrayBuffer> {
  const response = kind === "response";
  const control = response ? [integer(200)] : ["GET","https","example.test","/get"].map(string);
  if (indeterminate) return concat([integer(response ? 3 : 2), ...control,
    ...(response ? [string("content-type"),string("text/plain")] : []),integer(0),
    ...(response ? [string("he"),string("llo")] : []),integer(0),integer(0)]);
  return concat([integer(response ? 1 : 0), ...control,
    fieldSection(response ? [["content-type","text/plain"]] : []),
    field(response ? encoder.encode("hello") : new Uint8Array()), fieldSection([])]);
}
class Reader {
  offset = 0;
  constructor(readonly bytes: Uint8Array) {}
  get remaining() { return this.bytes.length - this.offset; }
  take(size: number) {
    if (!Number.isSafeInteger(size) || size < 0 || size > this.remaining) throw Error("Truncated binary message");
    const value = this.bytes.subarray(this.offset, this.offset + size);
    this.offset += size;
    return value;
  }
  integer() {
    const first = this.take(1)[0]!;
    const width = 1 << (first >>> 6);
    let n = BigInt(first & 63);
    for (const byte of this.take(width - 1)) n = n * 256n + BigInt(byte);
    if (n > BigInt(Number.MAX_SAFE_INTEGER)) throw Error("Integer exceeds fixture limit");
    return Number(n);
  }
  field() { return this.take(this.integer()); }
  ascii(bytes = this.field()) {
    if (bytes.some(byte => byte < 32 || byte > 126)) throw Error("Only printable ASCII fields are supported");
    if (bytes.length > 8192) throw Error("Field exceeds 8 KiB");
    return String.fromCharCode(...bytes);
  }
  fields(indeterminate = false): Fields {
    if (!this.remaining) return [];
    const reader = indeterminate ? this : new Reader(this.field());
    const fields: Fields = [];
    while (indeterminate || reader.remaining) {
      const nameBytes = reader.field();
      if (indeterminate && !nameBytes.length) break;
      const name = reader.ascii(nameBytes), value = reader.ascii();
      if (!/^[!#$%&'*+.^_\x60|~0-9a-z-]+$/.test(name) || fields.length >= 128) throw Error("Invalid or excessive fields");
      fields.push([name,value]);
    }
    return fields;
  }
  content(indeterminate: boolean): Uint8Array {
    if (!this.remaining) return new Uint8Array();
    if (!indeterminate) return this.field();
    const chunks: Uint8Array[] = [];
    for (;;) {
      const chunk = this.field();
      if (!chunk.length) return concat(chunks);
      if (chunks.length >= 4096) throw Error("Too many content chunks");
      chunks.push(chunk);
    }
  }
}
export function decodeBhttp(bytes: Uint8Array) {
  if (bytes.length > MAX_BYTES) throw Error("Message exceeds 1 MiB");
  const reader = new Reader(bytes);
  const framing = reader.integer();
  if (framing < 0 || framing > 3) throw Error("Invalid framing indicator");
  const indeterminate = framing >= 2;
  const request = framing % 2 === 0;
  const informational: { status: number; headers: Fields }[] = [];
  let control: Record<string, string | number>;
  if (request) {
    const method = reader.ascii(), scheme = reader.ascii(), authority = reader.ascii(), path = reader.ascii();
    if (!/^[A-Za-z!#$%&'*+.^_\x60|~0-9-]+$/.test(method) || !/^[a-z][a-z0-9+.-]*$/.test(scheme) || !path) throw Error("Invalid request control data");
    control = { method, scheme, authority, path };
  } else {
    let status = reader.integer();
    while (status >= 100 && status < 200) {
      if (informational.length >= 16) throw Error("Too many informational responses");
      informational.push({ status, headers: reader.fields(indeterminate) });
      status = reader.integer();
    }
    if (status < 200 || status > 599) throw Error("Invalid final status");
    control = { status };
  }
  const headers = reader.fields(indeterminate);
  const content = reader.content(indeterminate);
  const trailers = reader.fields(indeterminate);
  const padding = reader.take(reader.remaining);
  if (padding.some(byte => byte !== 0)) throw Error("Nonzero padding");
  return { kind: request ? "request" : "response", control, informational, headers, contentBase64: base64(content), trailers, padding: padding.length };
}
