"use server";

import { revalidatePath } from "next/cache";
import { requireAuth, clearGitHubAuth } from "@/lib/auth";
import {
  createApiKey,
  createWebhook,
  deleteWebhook,
  revokeApiKey,
  updateNotificationSettings,
} from "@/lib/settings";
import { logActivity } from "@/lib/analytics";

export interface SettingsActionState {
  error?: string;
  success?: boolean;
  message?: string;
  plainTextKey?: string;
}

export async function updateNotificationsAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const user = await requireAuth();

  const data = {
    email_test_complete: formData.get("email_test_complete") === "on",
    email_coverage_drops: formData.get("email_coverage_drops") === "on",
    email_weekly_digest: formData.get("email_weekly_digest") === "on",
    slack_test_complete: formData.get("slack_test_complete") === "on",
    slack_coverage_drops: formData.get("slack_coverage_drops") === "on",
    pr_comments: formData.get("pr_comments") === "on",
  };

  await updateNotificationSettings(user.id, data);

  await logActivity({
    user_id: user.id,
    action: "notification_settings_update",
    description: "Updated notification preferences",
  });

  revalidatePath("/dashboard/settings");
  return { success: true, message: "Notification settings updated." };
}

export async function createApiKeyAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const user = await requireAuth();
  const name = (formData.get("name") as string)?.trim();

  if (!name) {
    return { error: "API key name is required." };
  }

  const { plainTextKey } = await createApiKey(user.id, name);

  await logActivity({
    user_id: user.id,
    action: "api_key_created",
    description: `Created API key ${name}`,
  });

  revalidatePath("/dashboard/settings");
  return { success: true, plainTextKey };
}

export async function revokeApiKeyAction(apiKeyId: string): Promise<void> {
  const user = await requireAuth();
  await revokeApiKey(user.id, apiKeyId);

  await logActivity({
    user_id: user.id,
    action: "api_key_revoked",
    description: "Revoked API key",
  });

  revalidatePath("/dashboard/settings");
}

export async function createWebhookAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const user = await requireAuth();
  const url = (formData.get("url") as string)?.trim();
  const eventsRaw = (formData.get("events") as string)?.trim();

  if (!url || !eventsRaw) {
    return { error: "Webhook URL and events are required." };
  }

  const events = eventsRaw
    .split(",")
    .map((event) => event.trim())
    .filter(Boolean);

  if (events.length === 0) {
    return { error: "Provide at least one event." };
  }

  await createWebhook(user.id, { url, events });

  await logActivity({
    user_id: user.id,
    action: "webhook_created",
    description: `Created webhook for ${url}`,
  });

  revalidatePath("/dashboard/settings");
  return { success: true };
}

export async function deleteWebhookAction(webhookId: string): Promise<void> {
  const user = await requireAuth();
  await deleteWebhook(user.id, webhookId);

  await logActivity({
    user_id: user.id,
    action: "webhook_deleted",
    description: "Deleted webhook",
  });

  revalidatePath("/dashboard/settings");
}

export async function disconnectGitHubAction(): Promise<void> {
  const user = await requireAuth();
  await clearGitHubAuth(user.id);

  await logActivity({
    user_id: user.id,
    action: "github_disconnected",
    description: "Disconnected GitHub account",
  });

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/repositories/connect");
}
