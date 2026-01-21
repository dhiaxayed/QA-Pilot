import { getCurrentUser } from "@/lib/auth";
import { getUserRepositories } from "@/lib/repositories";
import { redirect } from "next/navigation";
import RepositoriesClient from "./repositories-client";

export default async function RepositoriesPage() {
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

  return <RepositoriesClient repositories={repositories} />;
}
