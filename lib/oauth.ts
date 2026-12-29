import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { env } from "./env";

export const OAUTH_COOKIE = "oauth";

export const randomToken = () => randomBytes(32).toString("base64url");

export const challengeFor = (verifier: string) =>
  createHash("sha256").update(verifier).digest("base64url");

/** Trades the one-time code for the GitHub profile. The access token is then discarded. */
export async function fetchGitHubUser(code: string, verifier: string) {
  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env("GITHUB_CLIENT_ID"),
      client_secret: env("GITHUB_CLIENT_SECRET"),
      code,
      code_verifier: verifier,
    }),
  });
  // GitHub reports a bad code as 200 with an `error` field.
  const token = await tokenResponse.json();
  if (!token.access_token) throw new Error(`GitHub token exchange failed: ${token.error}`);

  const userResponse = await fetch("https://api.github.com/user", {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token.access_token}`,
      "User-Agent": "expenses-tracker",
    },
  });
  if (!userResponse.ok) throw new Error(`GitHub profile request failed: ${userResponse.status}`);
  const profile = await userResponse.json();
  return { id: Number(profile.id), login: String(profile.login) };
}
