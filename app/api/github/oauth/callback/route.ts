import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  exchangeCodeForToken,
  fetchGitHubPrimaryEmail,
  fetchGitHubUser,
} from "@/lib/github";
import {
  createSession,
  createUser,
  getCurrentUser,
  getUserByEmail,
  getUserByGitHubId,
  updateGitHubAuth,
} from "@/lib/auth";

function safeRedirectPath(value: string | null, fallback: string) {
  if (value && value.startsWith("/")) {
    return value;
  }
  return fallback;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieStore = await cookies();
  const storedState = cookieStore.get("github_oauth_state")?.value;
  const mode = cookieStore.get("github_oauth_mode")?.value || "connect";
  const returnToCookie = cookieStore.get("github_oauth_return_to")?.value;

  cookieStore.delete("github_oauth_state");
  cookieStore.delete("github_oauth_mode");
  cookieStore.delete("github_oauth_return_to");

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(
      new URL("/login?error=github_oauth_state", request.url)
    );
  }

  try {
    const token = await exchangeCodeForToken(code);
    const githubUser = await fetchGitHubUser(token);
    const email = await fetchGitHubPrimaryEmail(token);

    let user = await getCurrentUser();
    if (!user) {
      user =
        (await getUserByGitHubId(String(githubUser.id))) ||
        (email ? await getUserByEmail(email) : null);

      if (!user) {
        const fallbackEmail = email || `github_${githubUser.id}@users.noreply.github.com`;
        const fallbackName = githubUser.name || githubUser.login;
        const randomPassword = crypto.randomUUID();
        user = await createUser(fallbackEmail, randomPassword, fallbackName, "free");
      }

      await updateGitHubAuth(user.id, {
        github_id: String(githubUser.id),
        github_username: githubUser.login,
        github_access_token: token,
      });

      await createSession(user.id);
    } else {
      await updateGitHubAuth(user.id, {
        github_id: String(githubUser.id),
        github_username: githubUser.login,
        github_access_token: token,
      });
    }

    const defaultRedirect = mode === "connect" ? "/dashboard/repositories/connect" : "/dashboard";
    const redirectTo = safeRedirectPath(returnToCookie, defaultRedirect);
    return NextResponse.redirect(new URL(redirectTo, request.url));
  } catch (error) {
    console.error("GitHub OAuth failed:", error);
    return NextResponse.redirect(
      new URL("/login?error=github_oauth_failed", request.url)
    );
  }
}
