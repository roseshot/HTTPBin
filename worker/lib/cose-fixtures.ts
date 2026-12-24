import { encoder } from "./http";
import { concat, fromBase64 } from "./bhttp";
import { ed25519PublicKey } from "./advanced-fixtures";

// RFC 9052 tagged COSE_Sign1, RFC 9864 fully specified Ed25519 (-19).
// Fixed protected {1:-19}, empty unprotected map and external AAD.
const protectedMap = Uint8Array.of(0xa1, 0x01, 0x32);
const prefix = Uint8Array.of(0xd2, 0x84, 0x43, 0xa1, 0x01, 0x32, 0xa0);
const privateKey = "MC4CAQAwBQYDK2VwBCIEIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZGhscHR4f";
const maxPayload = 512 * 1024;
export class CoseSignatureError extends Error {}

function bstr(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const n = bytes.length;
  const head =
    n < 24
      ? Uint8Array.of(0x40 + n)
      : n <= 255
        ? Uint8Array.of(0x58, n)
        : n <= 65535
          ? Uint8Array.of(0x59, n >>> 8, n & 255)
          : Uint8Array.of(0x5a, n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
  return concat([head, bytes]);
}
function signatureStructure(payload: Uint8Array): Uint8Array<ArrayBuffer> {
  return concat([
    Uint8Array.of(0x84, 0x6a),
    encoder.encode("Signature1"),
    bstr(protectedMap),
    Uint8Array.of(0x40),
    bstr(payload),
  ]);
}
export async function signCose(payload: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  if (payload.length > maxPayload) throw Error("Payload exceeds 512 KiB");
  const key = await crypto.subtle.importKey(
    "pkcs8",
    fromBase64(privateKey),
    { name: "Ed25519" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("Ed25519", key, signatureStructure(payload)),
  );
  return concat([prefix, bstr(payload), bstr(signature)]);
}
export async function verifyCose(
  message: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!prefix.every((byte, index) => message[index] === byte))
    throw Error("Unsupported COSE profile");
  let pos = prefix.length;
  function readBytes(limit: number): Uint8Array<ArrayBuffer> {
    const first = message[pos++];
    if (first === undefined || first >>> 5 !== 2) throw Error("Expected byte string");
    let length = first & 31;
    if (length >= 24) {
      const width = length === 24 ? 1 : length === 25 ? 2 : length === 26 ? 4 : 0;
      if (!width || pos + width > message.length) throw Error("Invalid byte string length");
      length = 0;
      for (let i = 0; i < width; i++) length = length * 256 + message[pos++]!;
      if (length < (width === 1 ? 24 : width === 2 ? 256 : 65536))
        throw Error("Nonminimal byte string length");
    }
    if (length > limit || pos + length > message.length)
      throw Error("Truncated or oversized byte string");
    const bytes = message.slice(pos, pos + length);
    pos += length;
    return bytes;
  }
  const payload = readBytes(maxPayload),
    signature = readBytes(64);
  if (signature.length !== 64 || pos !== message.length)
    throw Error("Invalid signature length or trailing data");
  const key = await crypto.subtle.importKey(
    "raw",
    fromBase64(ed25519PublicKey),
    { name: "Ed25519" },
    false,
    ["verify"],
  );
  if (!(await crypto.subtle.verify("Ed25519", key, signature, signatureStructure(payload))))
    throw new CoseSignatureError("Signature mismatch");
  return payload;
}
