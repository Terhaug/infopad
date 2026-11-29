import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Local runs read .env.local (never committed). Migrations use the direct (unpooled) connection.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "" },
});
