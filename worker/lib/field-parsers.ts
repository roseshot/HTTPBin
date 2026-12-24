// Bounded ASCII HTTP field inspection. Never interpret values as trusted routing data.
class FieldReader {
  private pos = 0;
  constructor(private readonly input: string) {
    if (
      input.length > 8192 ||
      [...input].some((c) => c !== "\t" && (c.charCodeAt(0) < 32 || c.charCodeAt(0) > 126))
    )
      throw Error("Invalid ASCII field");
  }
  get end() {
    return this.pos === this.input.length;
  }
  peek() {
    return this.input[this.pos] ?? "";
  }
  ows() {
    while (this.peek() === " " || this.peek() === "\t") this.pos++;
  }
  consume(c: string) {
    if (this.peek() !== c) return false;
    this.pos++;
    return true;
  }
  expect(c: string) {
    if (!this.consume(c)) throw Error("Expected separator");
  }
  token() {
    const match = /^[!#$%&'*+.^_\x60|~0-9A-Za-z-]+/.exec(this.input.slice(this.pos));
    if (!match) throw Error("Expected token");
    this.pos += match[0].length;
    return match[0];
  }
  value() {
    if (!this.consume('"')) return this.token();
    let value = "";
    while (!this.end) {
      const c = this.input[this.pos++]!;
      if (c === '"') return value;
      if (c === "\\") {
        if (this.end) throw Error("Truncated escape");
        value += this.input[this.pos++]!;
      } else value += c;
    }
    throw Error("Unterminated quoted string");
  }
  target() {
    this.expect("<");
    const start = this.pos;
    while (!this.end && this.peek() !== ">") {
      if (this.peek() === "<" || this.peek() === '"' || this.peek() === " " || this.peek() === "\t")
        throw Error("Invalid link target");
      this.pos++;
    }
    const target = this.input.slice(start, this.pos);
    this.expect(">");
    return target;
  }
}
export function parseForwarded(value: string): Record<string, string>[] {
  const reader = new FieldReader(value);
  const elements: Record<string, string>[] = [];
  reader.ows();
  if (reader.end) return elements;
  for (;;) {
    if (elements.length >= 64) throw Error("Too many elements");
    const element: Record<string, string> = Object.create(null);
    let count = 0;
    for (;;) {
      if (++count > 32) throw Error("Too many parameters");
      const name = reader.token().toLowerCase();
      reader.expect("=");
      if (Object.hasOwn(element, name)) throw Error("Duplicate Forwarded parameter");
      element[name] = reader.value();
      reader.ows();
      if (!reader.consume(";")) break;
      reader.ows();
    }
    elements.push(element);
    if (reader.end) return elements;
    reader.expect(",");
    reader.ows();
  }
}

type LinkParameter = { name: string; value: string | null };
export function parseLinkField(value: string) {
  const reader = new FieldReader(value);
  const links: { target: string; parameters: LinkParameter[]; relations: string[] }[] = [];
  reader.ows();
  if (reader.end) return links;
  for (;;) {
    if (links.length >= 64) throw Error("Too many links");
    const target = reader.target();
    const parameters: LinkParameter[] = [];
    reader.ows();
    while (reader.consume(";")) {
      if (parameters.length >= 32) throw Error("Too many link parameters");
      reader.ows();
      const name = reader.token().toLowerCase();
      reader.ows();
      let value: string | null = null;
      if (reader.consume("=")) {
        reader.ows();
        value = reader.value();
      }
      parameters.push({ name, value });
      reader.ows();
    }
    const rel = parameters.find((p) => p.name === "rel")?.value;
    const relations = rel ? rel.split(/ +/).filter(Boolean) : [];
    links.push({ target, parameters, relations });
    if (reader.end) return links;
    reader.expect(",");
    reader.ows();
  }
}

export const languages = ["en", "en-GB", "zh-CN", "zh-TW", "ja", "fr", "de"] as const;
type Language = (typeof languages)[number];
export function negotiateLanguage(header: string | null): Language | null {
  if (header === null || !header.trim()) return "en";
  if (header.length > 8192) throw Error("Language field too long");
  const parts = header
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length > 64) throw Error("Too many language ranges");
  const ranges = parts.map((part, order) => {
    const match =
      /^(\*|[a-z]{1,8}(?:-[a-z0-9]{1,8})*)(?:[ \t]*;[ \t]*q=(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?$/i.exec(
        part,
      );
    if (!match) throw Error("Invalid language range or weight");
    const range = match[1]!.toLowerCase();
    return {
      range,
      q: match[2] === undefined ? 1 : Number(match[2]),
      specificity: range === "*" ? 0 : range.split("-").length,
      order,
    };
  });
  const candidates = languages.flatMap((language) => {
    const tag = language.toLowerCase();
    const best = ranges
      .filter((r) => r.range === "*" || tag === r.range || tag.startsWith(r.range + "-"))
      .sort((a, b) => b.specificity - a.specificity || a.order - b.order)[0];
    return best && best.q > 0 ? [{ language, ...best }] : [];
  });
  candidates.sort((a, b) => b.q - a.q || b.specificity - a.specificity || a.order - b.order);
  return candidates[0]?.language ?? null;
}
