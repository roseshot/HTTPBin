import { encoder } from "./http";
import { concat } from "./bhttp";
import { base64url, unbase64url, canonicalJson, object } from "./data-codecs";

// Public deterministic test key. Do not send secrets or use for real confidentiality.
const protectedHeader = base64url(
  encoder.encode('{"alg":"dir","enc":"A256GCM","kid":"httpbin-jwe-demo"}'),
);
const key = () =>
  crypto.subtle.importKey(
    "raw",
    Uint8Array.from({ length: 32 }, (_, i) => i),
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
const maxPayload = 512 * 1024;
export class JweAuthenticationError extends Error {}
export async function encryptJwe(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  if (bytes.length > maxPayload) throw Error("Payload limit");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: encoder.encode(protectedHeader), tagLength: 128 },
      await key(),
      bytes,
    ),
  );
  return [
    protectedHeader,
    "",
    base64url(iv),
    base64url(encrypted.subarray(0, -16)),
    base64url(encrypted.subarray(-16)),
  ].join(".");
}
export async function decryptJwe(compact: string): Promise<Uint8Array<ArrayBuffer>> {
  const parts = compact.split(".");
  if (parts.length !== 5 || parts[0] !== protectedHeader || parts[1] !== "")
    throw Error("Unsupported JWE profile");
  const iv = unbase64url(parts[2]!),
    ciphertext = unbase64url(parts[3]!),
    tag = unbase64url(parts[4]!);
  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length > maxPayload)
    throw Error("Invalid JWE lengths");
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode(parts[0]), tagLength: 128 },
        await key(),
        concat([ciphertext, tag]),
      ),
    );
  } catch {
    throw new JweAuthenticationError("Authentication tag mismatch");
  }
}

// RFC 7638/8037: select only required public members; no key possession check.
export async function jwkThumbprint(input: unknown): Promise<string> {
  const jwk = object(input);
  if (["d", "p", "q", "dp", "dq", "qi", "oth", "k"].some((name) => Object.hasOwn(jwk, name)))
    throw Error("Public keys only");
  function field(name: string): string {
    const value = jwk[name];
    if (typeof value !== "string" || !value || value.length > 8192)
      throw Error("Invalid key member");
    return value;
  }
  function bytes(name: string, expected?: number, unsigned = false): string {
    const value = field(name),
      decoded = unbase64url(value);
    if (
      !decoded.length ||
      (expected !== undefined && decoded.length !== expected) ||
      (unsigned && decoded[0] === 0)
    )
      throw Error("Invalid encoded key member");
    return value;
  }
  let required: Record<string, string>;
  switch (jwk.kty) {
    case "RSA":
      required = { kty: "RSA", e: bytes("e", undefined, true), n: bytes("n", undefined, true) };
      break;
    case "EC": {
      const crv = field("crv"),
        size = crv === "P-256" ? 32 : crv === "P-384" ? 48 : crv === "P-521" ? 66 : 0;
      if (!size) throw Error("Unsupported EC curve");
      required = { kty: "EC", crv, x: bytes("x", size), y: bytes("y", size) };
      break;
    }
    case "OKP": {
      const crv = field("crv"),
        size =
          crv === "Ed25519" || crv === "X25519"
            ? 32
            : crv === "Ed448"
              ? 57
              : crv === "X448"
                ? 56
                : 0;
      if (!size) throw Error("Unsupported OKP curve");
      required = { kty: "OKP", crv, x: bytes("x", size) };
      break;
    }
    default:
      throw Error("Unsupported public key type");
  }
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(canonicalJson(required)));
  return base64url(new Uint8Array(digest));
}
