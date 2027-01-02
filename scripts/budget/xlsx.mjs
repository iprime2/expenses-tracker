import { inflateRawSync } from "node:zlib";

// Reads what the budget import needs from an .xlsx: values, which cells hold a formula, dates and fills.
// An .xlsx is a zip of XML files with a fixed, simple shape, so this takes no library.

const MAX_FILE = 50 * 1024 * 1024;

function unzip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new Error("This is not an .xlsx file.");
  const files = new Map();
  let at = buffer.readUInt32LE(end + 16);
  for (let i = buffer.readUInt16LE(end + 10); i > 0; i--) {
    const method = buffer.readUInt16LE(at + 10);
    const size = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const local = buffer.readUInt32LE(at + 42);
    const name = buffer.toString("utf8", at + 46, at + 46 + nameLength);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const data = buffer.subarray(start, start + size);
    if (method !== 0 && method !== 8) throw new Error(`${name} is compressed in an unknown way.`);
    files.set(name, () => (method === 8 ? inflateRawSync(data, { maxOutputLength: MAX_FILE }) : data).toString("utf8"));
    at += 46 + nameLength + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
  }
  return files;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (text) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, decimal, name) =>
    name ? (ENTITIES[name] ?? all) : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal)),
  );
const attribute = (tag, name) => {
  const found = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return found && decode(found[1]);
};
const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => decode(m[1])).join("");
const inside = (xml, tag) => xml.match(new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`))?.[0] ?? "";

// Day 0 of a spreadsheet's calendar, for every date after February 1900.
const toDate = (serial) => new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86_400_000).toISOString().slice(0, 10);

function readStyles(xml) {
  const custom = new Map(
    [...xml.matchAll(/<numFmt\s[^>]*>/g)].map(([tag]) => [attribute(tag, "numFmtId"), attribute(tag, "formatCode")]),
  );
  const fills = [...inside(xml, "fills").matchAll(/<fill>([\s\S]*?)<\/fill>/g)].map(
    ([, fill]) => (/patternType="solid"/.test(fill) && attribute(fill.match(/<fgColor[^>]*>/)?.[0] ?? "", "rgb")) || null,
  );
  return [...inside(xml, "cellXfs").matchAll(/<xf\s[^>]*>/g)].map(([tag]) => {
    const id = attribute(tag, "numFmtId") ?? "0";
    const format = (custom.get(id) ?? "").replace(/"[^"]*"|\[[^\]]*\]|\\./g, "");
    return {
      date: (Number(id) >= 14 && Number(id) <= 22) || /[dy]/i.test(format),
      fill: fills[Number(attribute(tag, "fillId") ?? 0)] ?? null,
    };
  });
}

/** Every sheet by its title, as a Map from a cell like "B4" to `{ value, date, formula, fill }`. */
export function readWorkbook(buffer) {
  const files = unzip(buffer);
  const file = (name) => files.get(name)?.() ?? "";
  const shared = [...file("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  const styles = readStyles(file("xl/styles.xml"));
  const targets = new Map(
    [...file("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\s[^>]*>/g)].map(([tag]) => [
      attribute(tag, "Id"),
      attribute(tag, "Target").replace(/^\/?(xl\/)?/, "xl/"),
    ]),
  );
  const sheets = new Map();
  for (const [tag] of file("xl/workbook.xml").matchAll(/<sheet\s[^>]*>/g)) {
    const cells = new Map();
    for (const [, head, body = ""] of file(targets.get(attribute(tag, "r:id"))).matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const type = attribute(` ${head}`, "t") ?? "n";
      const raw = body.match(/<v[^>]*>([\s\S]*?)<\/v>/)?.[1];
      const style = styles[Number(attribute(` ${head}`, "s") ?? 0)] ?? { date: false, fill: null };
      let value = null;
      if (type === "inlineStr") value = textOf(body);
      else if (raw !== undefined) value = type === "s" ? shared[Number(raw)] : type === "n" ? Number(raw) : decode(raw);
      if (type === "e") value = null;
      const date = style.date && typeof value === "number" ? toDate(value) : null;
      cells.set(attribute(` ${head}`, "r"), { value, date, formula: /<f[\s>/]/.test(body), fill: style.fill });
    }
    sheets.set(attribute(tag, "name"), cells);
  }
  return sheets;
}
