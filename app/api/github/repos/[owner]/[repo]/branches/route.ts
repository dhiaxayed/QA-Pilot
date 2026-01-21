import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { fetchGitHubBranches } from "@/lib/github";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ owner: string; repo: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user.github_access_token) {
    return NextResponse.json({ error: "GitHub not connected" }, { status: 400 });
  }

  const { owner, repo } = await context.params;
  const fullName = `${owner}/${repo}`;
  const branches = await fetchGitHubBranches(user.github_access_token, fullName);

  return NextResponse.json(
    branches.map((branch) => ({
      name: branch.name,
      sha: branch.commit.sha,
    }))
  );
}
