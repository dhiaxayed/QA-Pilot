import { getCurrentUser } from "@/lib/auth";
import { getUserRepositories } from "@/lib/repositories";
import { redirect } from "next/navigation";
import GenerateTestsClient from "./generate-tests-client";

export default async function GenerateTestsPage({
  searchParams,
}: {
  searchParams: Promise<{ repo?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const repositories = (await getUserRepositories(user.id)).map((repo) => ({
    ...repo,
    created_at: repo.created_at.toISOString(),
    updated_at: repo.updated_at.toISOString(),
    last_synced_at: repo.last_synced_at ? repo.last_synced_at.toISOString() : null,
  }));
  const params = await searchParams;

  return (
    <GenerateTestsClient
      repositories={repositories}
      initialRepoId={params.repo || ""}
    />
  );
}
