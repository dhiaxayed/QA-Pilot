"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import {
  createRepository,
  deleteRepository,
  updateRepositorySettings,
} from "@/lib/repositories";
import { logActivity } from "@/lib/analytics";
import { checkPlanLimits, getUserSubscription, PLAN_LIMITS } from "@/lib/billing";
import { queryOne } from "@/lib/db";

export interface RepoActionState {
  error?: string;
  success?: boolean;
  repositoryId?: string;
  connectedCount?: number;
}

export async function connectRepositoryAction(
  _prevState: RepoActionState,
  formData: FormData
): Promise<RepoActionState> {
  const user = await requireAuth();

  const name = formData.get("name") as string;
  const fullName = formData.get("fullName") as string;
  const description = formData.get("description") as string;
  const language = formData.get("language") as string;
  const defaultBranch = formData.get("defaultBranch") as string;
  const isPrivate = formData.get("isPrivate") === "true";
  const cloneUrl = formData.get("cloneUrl") as string;

  if (!name || !fullName) {
    return { error: "Repository name is required" };
  }

  // Check plan limits
  const limits = await checkPlanLimits(user.id);
  if (!limits.canAddRepository) {
    return { error: limits.reason || "Repository limit reached" };
  }

  try {
    const repo = await createRepository(user.id, {
      name,
      full_name: fullName,
      description,
      language,
      default_branch: defaultBranch || "main",
      is_private: isPrivate,
      clone_url: cloneUrl,
    });

    await logActivity({
      user_id: user.id,
      repository_id: repo.id,
      action: "repository_connect",
      description: `Connected repository ${fullName}`,
    });

    revalidatePath("/dashboard/repositories");
    return { success: true, repositoryId: repo.id };
  } catch (error) {
    console.error("Failed to connect repository:", error);
    return { error: "Failed to connect repository" };
  }
}

export async function connectRepositoriesAction(
  _prevState: RepoActionState,
  formData: FormData
): Promise<RepoActionState> {
  const user = await requireAuth();

  const repositoriesJson = formData.get("repositories") as string;
  const settingsJson = formData.get("settings") as string;

  if (!repositoriesJson) {
    return { error: "No repositories selected" };
  }

  const repositories = JSON.parse(repositoriesJson) as Array<{
    id: string;
    name: string;
    full_name: string;
    description?: string | null;
    language?: string | null;
    default_branch?: string | null;
    is_private?: boolean;
    clone_url?: string | null;
  }>;
  const settings = settingsJson ? JSON.parse(settingsJson) : {};

  if (!Array.isArray(repositories) || repositories.length === 0) {
    return { error: "No repositories selected" };
  }

  const subscription = await getUserSubscription(user.id);
  const plan = (subscription?.plan || "free") as keyof typeof PLAN_LIMITS;
  const limit = PLAN_LIMITS[plan].repositories;
  const repoCount = await queryOne<{ count: number }>(
    `SELECT COUNT(*)::int as count FROM repositories WHERE user_id = $1`,
    [user.id]
  );

  if (limit !== -1 && (repoCount?.count || 0) + repositories.length > limit) {
    const remaining = Math.max(limit - (repoCount?.count || 0), 0);
    return { error: `Repository limit reached. You can add ${remaining} more.` };
  }

  let connectedCount = 0;

  for (const repo of repositories) {
    try {
      const created = await createRepository(user.id, {
        name: repo.name,
        full_name: repo.full_name,
        description: repo.description || undefined,
        language: repo.language || undefined,
        default_branch: repo.default_branch || "main",
        is_private: repo.is_private ?? false,
        clone_url: repo.clone_url || undefined,
        github_repo_id: repo.id,
      });

      if (Object.keys(settings).length > 0) {
        await updateRepositorySettings(created.id, user.id, settings);
      }

      await logActivity({
        user_id: user.id,
        repository_id: created.id,
        action: "repository_connect",
        description: `Connected repository ${created.full_name}`,
      });

      connectedCount += 1;
    } catch (error) {
      console.error("Failed to connect repository:", error);
    }
  }

  if (connectedCount === 0) {
    return { error: "No repositories were connected" };
  }

  revalidatePath("/dashboard/repositories");
  return { success: true, connectedCount };
}

export async function disconnectRepositoryAction(repoId: string): Promise<RepoActionState> {
  const user = await requireAuth();

  try {
    await deleteRepository(repoId, user.id);

    await logActivity({
      user_id: user.id,
      repository_id: repoId,
      action: "repository_disconnect",
      description: "Disconnected repository",
    });

    revalidatePath("/dashboard/repositories");
    return { success: true };
  } catch {
    return { error: "Failed to disconnect repository" };
  }
}

export async function updateRepositorySettingsAction(
  repoId: string,
  settings: Record<string, unknown>
): Promise<RepoActionState> {
  const user = await requireAuth();

  try {
    await updateRepositorySettings(repoId, user.id, settings);

    await logActivity({
      user_id: user.id,
      repository_id: repoId,
      action: "repository_settings_update",
      description: "Updated repository settings",
    });

    revalidatePath(`/dashboard/repositories/${repoId}`);
    return { success: true };
  } catch {
    return { error: "Failed to update settings" };
  }
}

export async function syncRepositoryAction(repoId: string): Promise<RepoActionState> {
  const user = await requireAuth();

  try {
    // In a real implementation, this would trigger a GitHub sync
    await logActivity({
      user_id: user.id,
      repository_id: repoId,
      action: "repository_sync",
      description: "Triggered repository sync",
    });

    revalidatePath(`/dashboard/repositories/${repoId}`);
    return { success: true };
  } catch {
    return { error: "Failed to sync repository" };
  }
}
