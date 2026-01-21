import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { fetchGitHubRepos } from "@/lib/github";
import { getUserRepositories } from "@/lib/repositories";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user.github_access_token) {
    return NextResponse.json({ error: "GitHub not connected" }, { status: 400 });
  }

  const repos = await fetchGitHubRepos(user.github_access_token);
  const connectedRepos = await getUserRepositories(user.id);
  const connectedIds = new Set(
    connectedRepos
      .map((repo) => repo.github_repo_id)
      .filter((value): value is string => Boolean(value))
  );

  const response = repos.map((repo) => ({
    id: String(repo.id),
    name: repo.name,
    full_name: repo.full_name,
    description: repo.description,
    language: repo.language,
    is_private: repo.private,
    default_branch: repo.default_branch,
    clone_url: repo.clone_url,
    html_url: repo.html_url,
    stars: repo.stargazers_count,
    updated_at: repo.updated_at,
    connected: connectedIds.has(String(repo.id)),
  }));

  return NextResponse.json(response);
}
