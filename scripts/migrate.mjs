import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env.local first.");
  process.exit(1);
}

const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
const statements = schema.split(/;\s*$/m).filter((s) => s.trim());
const sql = neon(process.env.DATABASE_URL);

await sql.transaction(statements.map((s) => sql.query(s)));
console.log(`Schema applied (${statements.length} statements).`);
