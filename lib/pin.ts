import "server-only";
import bcrypt from "bcrypt";
import { db } from "./db";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

/** Sets the first PIN. Returns false if one already exists. */
export async function setInitialPin(userId: number, pin: string): Promise<boolean> {
  const hash = await bcrypt.hash(pin, 12);
  const rows = await db()`
    UPDATE users SET pin_hash = ${hash}, pin_failed_attempts = 0, pin_locked_until = NULL
    WHERE id = ${userId} AND pin_hash IS NULL
    RETURNING id`;
  return rows.length === 1;
}

export type PinResult = { ok: true } | { ok: false; locked: boolean; attemptsLeft: number };

/**
 * A 4-digit PIN has only 10,000 values, so attempts are limited. Each attempt is counted
 * before the hash is compared, so parallel requests can't get extra guesses.
 */
export async function verifyPin(userId: number, pin: string): Promise<PinResult> {
  const sql = db();
  const [row] = await sql`
    UPDATE users SET
      pin_failed_attempts = CASE WHEN pin_locked_until IS NULL THEN pin_failed_attempts + 1 ELSE 1 END,
      pin_locked_until = CASE
        WHEN pin_locked_until IS NULL AND pin_failed_attempts + 1 >= ${MAX_ATTEMPTS}::int
        THEN NOW() + make_interval(mins => ${LOCK_MINUTES}::int)
      END
    WHERE id = ${userId} AND pin_hash IS NOT NULL
      AND (pin_locked_until IS NULL OR pin_locked_until <= NOW())
    RETURNING pin_hash, pin_failed_attempts`;

  if (!row) return { ok: false, locked: true, attemptsLeft: 0 };

  if (await bcrypt.compare(pin, row.pin_hash)) {
    await sql`UPDATE users SET pin_failed_attempts = 0, pin_locked_until = NULL WHERE id = ${userId}`;
    return { ok: true };
  }
  const attemptsLeft = MAX_ATTEMPTS - row.pin_failed_attempts;
  return { ok: false, locked: attemptsLeft <= 0, attemptsLeft };
}
