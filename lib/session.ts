import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify, SignJWT } from "jose";
import type { Currency } from "./constants";
import { db } from "./db";
import { env, isAllowedLogin } from "./env";

// Two cookies, two jobs:
//   session - who you are (GitHub), kept for 30 days
//   unlock  - PIN entered; no Max-Age, so the browser drops it on close
const SESSION_COOKIE = "session";
const UNLOCK_COOKIE = "unlock";
const SESSION_DAYS = 30;

type Audience = "session" | "unlock";

const secret = () => new TextEncoder().encode(env("AUTH_SECRET"));

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

function sign(userId: number, audience: Audience, expires: string) {
  return new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(secret());
}

async function readUserId(name: string, audience: Audience): Promise<number | null> {
  const token = (await cookies()).get(name)?.value;
  if (!token) return null;
  const key = secret();
  try {
    const { payload } = await jwtVerify(token, key, { audience, algorithms: ["HS256"] });
    return Number(payload.sub);
  } catch {
    return null;
  }
}

export async function startSession(userId: number) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await sign(userId, "session", `${SESSION_DAYS}d`), {
    ...cookieOptions,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  store.delete(UNLOCK_COOKIE);
}

export async function unlock(userId: number) {
  (await cookies()).set(UNLOCK_COOKIE, await sign(userId, "unlock", "7d"), cookieOptions);
}

export async function lock() {
  (await cookies()).delete(UNLOCK_COOKIE);
}

export async function endSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(UNLOCK_COOKIE);
}

export type User = { id: number; login: string; hasPin: boolean; defaultCurrency: Currency };

/** The signed-in GitHub user, whether or not the PIN has been entered. */
export const getUser = cache(async (): Promise<User | null> => {
  const id = await readUserId(SESSION_COOKIE, "session");
  if (id === null) return null;
  const [row] = await db()`
    SELECT id, github_login, pin_hash IS NOT NULL AS has_pin, default_currency FROM users WHERE id = ${id}`;
  if (!row || !isAllowedLogin(row.github_login)) return null;
  return { id: row.id, login: row.github_login, hasPin: row.has_pin, defaultCurrency: row.default_currency };
});

export async function isUnlocked(user: User): Promise<boolean> {
  return user.hasPin && (await readUserId(UNLOCK_COOKIE, "unlock")) === user.id;
}

/** Gate for every page and action that touches money data. */
export async function requireUnlockedUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  if (!(await isUnlocked(user))) redirect("/pin");
  return user;
}
