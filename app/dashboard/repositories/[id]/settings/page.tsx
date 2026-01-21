import { getCurrentUser } from "@/lib/auth";
import { getRepository } from "@/lib/repositories";
import { notFound, redirect } from "next/navigation";
import RepositorySettingsClient from "./repository-settings-client";

export default async function RepositorySettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const repo = await getRepository(id, user.id);
  if (!repo) {
    notFound();
  }

  const repository = {
    ...repo,
    created_at: repo.created_at.toISOString(),
    updated_at: repo.updated_at.toISOString(),
    last_synced_at: repo.last_synced_at ? repo.last_synced_at.toISOString() : null,
  };

  return <RepositorySettingsClient repository={repository} />;
}
