import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let instance: ReturnType<typeof create> | null = null;

function create() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("Missing environment variable DATABASE_URL");
  return drizzle({ client: neon(url), schema });
}

/** Neon over HTTP (no open connections to manage on serverless). Created on first use. */
export function db() {
  instance ??= create();
  return instance;
}
