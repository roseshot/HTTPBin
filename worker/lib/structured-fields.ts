// RFC 9651 parse-only fixture, with explicit JSON type tags.
type Bare = { type: "integer" | "decimal" | "string" | "token" | "bytes" | "boolean" | "date" | "display-string"; value: string | number | boolean };
type Params = Record<string, Bare>;
type Item = { value: Bare; params: Params };
type Member = Item | { items: Item[]; params: Params };
export type FieldKind = "item" | "list" | "dictionary";
const yes = (): Bare => ({type:"boolean",value:true});

class Parser {
  private pos = 0;
  constructor(private readonly input: string) {
    if (input.length > 8192 || [...input].some(char => char !== "\t" && (char.charCodeAt(0) < 32 || char.charCodeAt(0) > 126))) throw Error("Field must be ASCII, at most 8192 characters");
  }
  private peek() { return this.input[this.pos] ?? ""; }
  private take() { return this.input[this.pos++] ?? ""; }
  private match(regex: RegExp): string {
    const result = regex.exec(this.input.slice(this.pos));
    if (!result) throw Error("Invalid field at offset " + this.pos);
    this.pos += result[0].length;
    return result[0];
  }
  private consume(value: string): boolean {
    if (this.peek() !== value) return false;
    this.pos++; return true;
  }
  private expect(value: string) { if (!this.consume(value)) throw Error("Expected " + value + " at offset " + this.pos); }
  private spaces() { while (this.peek() === " ") this.pos++; }
  private ows() { while (this.peek() === " " || this.peek() === "\t") this.pos++; }
  private key() { return this.match(/^[a-z*][a-z0-9_.*-]*/); }
  private number(date = false): Bare {
    const text = this.match(/^-?\d+(?:\.\d+)?/);
    const digits = text.replace(/^-/,"").split(".");
    if (digits.length === 2) {
      if (date || digits[0]!.length > 12 || digits[1]!.length > 3) throw Error("Invalid decimal");
      return {type:"decimal",value:Number(text)};
    }
    if (digits[0]!.length > 15) throw Error("Invalid integer");
    return {type:date?"date":"integer",value:Number(text)};
  }
  private quoted(display: boolean): Bare {
    this.expect('"');
    const bytes: number[] = [];
    while (this.peek()) {
      let char = this.take();
      if (char === '"') {
        const value = display ? new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(bytes)) : String.fromCharCode(...bytes);
        return {type:display?"display-string":"string",value};
      }
      if (display && char === "%") {
        bytes.push(parseInt(this.match(/^[0-9a-f]{2}/),16)); continue;
      }
      if (!display && char === "\\") {
        char = this.take();
        if (char !== "\\" && char !== '"') throw Error("Invalid string escape");
      }
      const code = char.charCodeAt(0);
      if (!(code >= 32 && code <= 126)) throw Error("Invalid string character");
      bytes.push(code);
    }
    throw Error("Unterminated string");
  }
  private bare(): Bare {
    if (this.consume("@")) return this.number(true);
    if (this.consume("%")) return this.quoted(true);
    if (this.peek() === '"') return this.quoted(false);
    if (this.consume("?")) {
      const value = this.take();
      if (value !== "0" && value !== "1") throw Error("Invalid boolean");
      return {type:"boolean",value:value==="1"};
    }
    if (this.consume(":")) {
      const text = this.match(/^[A-Za-z0-9+/]*={0,2}/);
      this.expect(":");
      return {type:"bytes",value:btoa(atob(text))};
    }
    if (/^[-0-9]$/.test(this.peek())) return this.number();
    return {type:"token",value:this.match(/^[A-Za-z*][A-Za-z0-9!#$%&'*+.^_\x60|~:/-]*/)};
  }
  private params(): Params {
    const params: Params = Object.create(null);
    while (this.consume(";")) {
      this.spaces();
      const key = this.key();
      params[key] = this.consume("=") ? this.bare() : yes();
    }
    return params;
  }
  private item(): Item { return {value:this.bare(),params:this.params()}; }
  private member(): Member {
    if (!this.consume("(")) return this.item();
    const items: Item[] = [];
    this.spaces();
    while (!this.consume(")")) {
      items.push(this.item());
      if (this.peek() === ")") continue;
      this.expect(" "); this.spaces();
    }
    return {items,params:this.params()};
  }
  parse(kind: FieldKind) {
    this.spaces();
    if (kind === "item") {
      const result = this.item(); this.spaces();
      if (this.pos !== this.input.length) throw Error("Unexpected trailing data");
      return result;
    }
    const list: Member[] = [];
    const dictionary: Record<string, Member> = Object.create(null);
    while (this.pos < this.input.length) {
      if (kind === "dictionary") {
        const key = this.key();
        dictionary[key] = this.consume("=") ? this.member() : {value:yes(),params:this.params()};
      } else list.push(this.member());
      this.ows();
      if (this.pos === this.input.length) break;
      this.expect(","); this.ows();
      if (this.pos === this.input.length) throw Error("Trailing comma");
    }
    return kind === "dictionary" ? dictionary : list;
  }
}
export function parseStructuredField(kind: FieldKind, field: string) {
  return new Parser(field).parse(kind);
}
