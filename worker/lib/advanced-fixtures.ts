import { encoder } from "./http";
import { base64, concat, fromBase64 } from "./bhttp";

export const signatureInput =
  'sig1=("@method" "@path" "content-digest");keyid="httpbin-demo";alg="hmac-sha256"';
const signatureKey = () =>
  crypto.subtle.importKey(
    "raw",
    encoder.encode("httpbin-public-test-key"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
export function signatureBase(digest: string) {
  return (
    '"@method": POST\n"@path": /signature/verify\n"content-digest": ' +
    digest +
    '\n"@signature-params": ' +
    signatureInput.slice(5)
  );
}
export async function signFixture(digest: string) {
  return (
    "sig1=:" +
    base64(
      new Uint8Array(
        await crypto.subtle.sign(
          "HMAC",
          await signatureKey(),
          encoder.encode(signatureBase(digest)),
        ),
      ),
    ) +
    ":"
  );
}
export async function verifyFixture(digest: string, signature: string): Promise<boolean> {
  const match = /^sig1=:([A-Za-z0-9+/]{43}=):$/.exec(signature);
  if (!match) return false;
  try {
    return await crypto.subtle.verify(
      "HMAC",
      await signatureKey(),
      fromBase64(match[1]!),
      encoder.encode(signatureBase(digest)),
    );
  } catch {
    return false;
  }
}

// RFC 9842 raw dictionary and a real libzstd dictionary-compressed frame.
// Independently verified by decompressing with the dictionary when generated.
export const dictionary =
  "HTTPBin dictionary compression fixture: application-layer HTTP protocol testing.\n".repeat(16);
export const dictionaryContent =
  "HTTPBin dictionary compression fixture: application-layer HTTP protocol testing.\nHTTPBin dictionary compression fixture: updated response.\n";
export const dictionaryHash = "KFIOgnh9jKzAEUkPS32J6gn/9ExxnVKomEWRtM6LjFI=";
export const dczFrame =
  "XipNGCAAAAAoUg6CeH2MrMARSQ9LfYnqCf/0THGdUqiYRZG0zouMUii1L/0gi80AAJB1cGRhdGVkIHJlc3BvbnNlLgoBAJZKAxA=";

export const concealedExample = {
  exporter: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4v",
  publicKey: "A6EHv_POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg",
  proof: "W5OmQ1rzz_hrOcR98t0aBZ9Yo4zwXjNSOpizPpdWmTUTs6KY-pQ-f4OZtGLN5oqbRO4BQpLCEQVwD2adbA4vCQ",
  verification: "ICEiIyQlJicoKSorLC0uLw",
};
function fromUrl(value: unknown, length: number): Uint8Array<ArrayBuffer> {
  if (typeof value !== "string" || value.length > 128 || !/^[A-Za-z0-9_-]+$/.test(value))
    throw Error("Invalid base64url");
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const bytes = fromBase64(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  if (bytes.length !== length) throw Error("Invalid field length");
  return bytes;
}
export async function verifyConcealedFixture(value: unknown) {
  if (!value || typeof value !== "object") throw Error("Expected object");
  const input = value as Record<string, unknown>;
  const exporter = fromUrl(input.exporter, 48),
    publicKey = fromUrl(input.publicKey, 32);
  const proof = fromUrl(input.proof, 64),
    verification = fromUrl(input.verification, 16);
  let difference = 0;
  for (let i = 0; i < 16; i++) difference |= exporter[i + 32]! ^ verification[i]!;
  if (difference !== 0) return false;
  const signed = concat([
    new Uint8Array(64).fill(32),
    encoder.encode("HTTP Concealed Authentication"),
    Uint8Array.of(0),
    exporter.subarray(0, 32),
  ]);
  const key = await crypto.subtle.importKey("raw", publicKey, { name: "Ed25519" }, false, [
    "verify",
  ]);
  return crypto.subtle.verify("Ed25519", key, proof, signed);
}

// RFC 9421 Ed25519 profile with deliberately public test-only key material.
export const ed25519SignatureInput =
  'sig1=("@method" "@path" "content-digest");keyid="httpbin-ed25519-demo";alg="ed25519"';
export const ed25519PublicKey = "A6EHv/POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg=";
const ed25519PrivateKey = "MC4CAQAwBQYDK2VwBCIEIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZGhscHR4f";
export function ed25519Base(digest: string) {
  return signatureBase(digest).replace(signatureInput.slice(5), ed25519SignatureInput.slice(5));
}
export async function signEd25519(digest: string) {
  const key = await crypto.subtle.importKey(
    "pkcs8",
    fromBase64(ed25519PrivateKey),
    { name: "Ed25519" },
    false,
    ["sign"],
  );
  return (
    "sig1=:" +
    base64(
      new Uint8Array(await crypto.subtle.sign("Ed25519", key, encoder.encode(ed25519Base(digest)))),
    ) +
    ":"
  );
}
export async function verifyEd25519(digest: string, signature: string): Promise<boolean> {
  const match = /^sig1=:([A-Za-z0-9+/]{86}==):$/.exec(signature);
  if (!match) return false;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      fromBase64(ed25519PublicKey),
      { name: "Ed25519" },
      false,
      ["verify"],
    );
    return await crypto.subtle.verify(
      "Ed25519",
      key,
      fromBase64(match[1]!),
      encoder.encode(ed25519Base(digest)),
    );
  } catch {
    return false;
  }
}
// Brotli 1.2.0 raw prefix dictionary, quality 11, lgwin 22; decoded with
// BrotliDecoderAttachDictionary and verified against dictionaryContent.
export const dcbFrame =
  "/0RDQihSDoJ4fYyswBFJD0t9ieoJ//RMcZ1SqJhFkbTOi4xSG4oA+CUUuhBDFAlMZsJNT09R7zEU";
