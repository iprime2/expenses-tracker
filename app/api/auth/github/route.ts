import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { challengeFor, OAUTH_COOKIE, randomToken } from "@/lib/oauth";

export async function GET(request: NextRequest) {
  const state = randomToken();
  const verifier = randomToken();

  (await cookies()).set(OAUTH_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/github",
    maxAge: 600,
  });

  const url = new URL("https://github.com/login/oauth/authorize");
  // No scope: public profile (id and username) is all we need.
  url.search = new URLSearchParams({
    client_id: env("GITHUB_CLIENT_ID"),
    redirect_uri: new URL("/api/auth/github/callback", request.nextUrl.origin).toString(),
    state,
    code_challenge: challengeFor(verifier),
    code_challenge_method: "S256",
  }).toString();
  return NextResponse.redirect(url);
}
