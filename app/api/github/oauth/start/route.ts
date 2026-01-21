import { NextRequest, NextResponse } from "next/server";
import { getGitHubAuthUrl } from "@/lib/github";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") || "connect";
  const returnTo = url.searchParams.get("returnTo") || "/dashboard/repositories/connect";

  const state = crypto.randomUUID();
  const scopes = ["repo", "read:org", "user:email"];
  const authUrl = getGitHubAuthUrl(state, scopes);

  const response = NextResponse.redirect(authUrl);
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };

  response.cookies.set("github_oauth_state", state, cookieOptions);
  response.cookies.set("github_oauth_mode", mode, cookieOptions);
  response.cookies.set("github_oauth_return_to", returnTo, cookieOptions);

  return response;
}
