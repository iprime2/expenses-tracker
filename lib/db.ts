import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { env } from "./env";

let client: NeonQueryFunction<false, false> | undefined;

// Created on first use so `next build` works without a database.
export function db() {
  return (client ??= neon(env("DATABASE_URL")));
}
