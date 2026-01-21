import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function splitStatements(content) {
  const withoutLineComments = content
    .split(/\r?\n/)
    .map((line) => (line.trim().startsWith("--") ? "" : line))
    .join("\n");

  return withoutLineComments
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("Missing DATABASE_URL.");
    process.exit(1);
  }

  const sql = neon(databaseUrl);

  await sql`CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename TEXT UNIQUE NOT NULL,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    )`;

  const appliedRows = await sql`SELECT filename FROM schema_migrations`;
  const applied = new Set(appliedRows.map((row) => row.filename));

  const migrationFiles = fs
    .readdirSync(__dirname)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of migrationFiles) {
    if (applied.has(file)) {
      continue;
    }

    const fullPath = path.join(__dirname, file);
    const contents = fs.readFileSync(fullPath, "utf8");
    const statements = splitStatements(contents);

    if (statements.length === 0) {
      continue;
    }

    console.log(`Applying migration: ${file}`);

    try {
      await sql`BEGIN`;
      for (const statement of statements) {
        await sql.query(statement);
      }
      await sql`INSERT INTO schema_migrations (filename) VALUES (${file})`;
      await sql`COMMIT`;
    } catch (error) {
      await sql`ROLLBACK`;
      console.error(`Failed to apply migration ${file}`);
      throw error;
    }
  }

  console.log("Migrations complete.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
