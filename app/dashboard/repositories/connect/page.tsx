import { getCurrentUser } from "@/lib/auth";
import { fetchGitHubRepos } from "@/lib/github";
import { getUserRepositories } from "@/lib/repositories";
import { redirect } from "next/navigation";
import ConnectRepositoryClient, { ConnectableRepo } from "./connect-client";

export default async function ConnectRepositoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  let repos: ConnectableRepo[] = [];
  if (user.github_access_token) {
    const githubRepos = await fetchGitHubRepos(user.github_access_token);
    const connected = await getUserRepositories(user.id);
    const connectedIds = new Set(
      connected
        .map((repo) => repo.github_repo_id)
        .filter((value): value is string => Boolean(value))
    );

    repos = githubRepos.map((repo) => ({
      id: String(repo.id),
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description || "No description provided.",
      isPrivate: repo.private,
      language: repo.language || "Unknown",
      stars: repo.stargazers_count,
      updatedAt: repo.updated_at,
      defaultBranch: repo.default_branch,
      cloneUrl: repo.clone_url,
      connected: connectedIds.has(String(repo.id)),
    }));
  }

  return (
    <ConnectRepositoryClient
      isGitHubConnected={Boolean(user.github_access_token)}
      availableRepos={repos}
    />
  );
}
