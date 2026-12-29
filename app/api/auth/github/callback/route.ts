import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_TRIP } from "@/lib/constants";
import { db } from "@/lib/db";
import { isAllowedLogin } from "@/lib/env";
import { fetchGitHubUser, OAUTH_COOKIE } from "@/lib/oauth";
import { startSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin));

  const store = await cookies();
  const [state, verifier] = store.get(OAUTH_COOKIE)?.value.split(".") ?? [];
  store.delete({ name: OAUTH_COOKIE, path: "/api/auth/github" });

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (!code || !state || !verifier || params.get("state") !== state) {
    return to("/login?error=failed");
  }

  let profile;
  try {
    profile = await fetchGitHubUser(code, verifier);
  } catch (error) {
    console.error(error);
    return to("/login?error=failed");
  }
  if (!isAllowedLogin(profile.login)) return to("/login?error=not-allowed");

  // First sign-in only, so a starter trip the user deletes stays deleted.
  const [user] = await db()`
    WITH u AS (
      INSERT INTO users (github_id, github_login) VALUES (${profile.id}, ${profile.login})
      ON CONFLICT (github_id) DO UPDATE SET github_login = EXCLUDED.github_login
      RETURNING id, xmax = 0 AS is_new
    ), t AS (
      INSERT INTO trips (user_id, slug, name)
      SELECT id, ${DEFAULT_TRIP.slug}, ${DEFAULT_TRIP.name} FROM u WHERE is_new
    )
    SELECT id FROM u`;

  await startSession(user!.id);
  return to("/pin");
}
