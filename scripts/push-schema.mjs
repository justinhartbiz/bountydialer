import fs from "node:fs/promises";
import postgres from "postgres";

const connectionString = process.env.SUPABASE_DB_URL;

if (!connectionString) {
  console.error("SUPABASE_DB_URL is required.");
  process.exit(1);
}

const sqlText = await fs.readFile(new URL("../docs/launch/schema.sql", import.meta.url), "utf8");
const db = postgres(connectionString, {
  ssl: "require",
  max: 1
});

try {
  await db.unsafe(sqlText);
  console.log("Schema applied successfully.");
} finally {
  await db.end({ timeout: 5 });
}
