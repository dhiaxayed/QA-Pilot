import { getCurrentUser, getSession } from "@/lib/auth";
import { getApiKeys, getNotificationSettings, getWebhooks } from "@/lib/settings";
import { redirect } from "next/navigation";
import SettingsClient from "./settings-client";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [notifications, apiKeys, webhooks, session] = await Promise.all([
    getNotificationSettings(user.id),
    getApiKeys(user.id),
    getWebhooks(user.id),
    getSession(),
  ]);

  const serializedNotifications = {
    ...notifications,
    updated_at: notifications.updated_at.toISOString(),
  };
  const serializedApiKeys = apiKeys.map((key) => ({
    ...key,
    created_at: key.created_at.toISOString(),
    last_used_at: key.last_used_at ? key.last_used_at.toISOString() : null,
  }));
  const serializedWebhooks = webhooks.map((webhook) => ({
    ...webhook,
    created_at: webhook.created_at.toISOString(),
  }));

  return (
    <SettingsClient
      user={{
        name: user.name || "",
        email: user.email,
        company: user.company || "",
        timezone: user.timezone || "America/New_York",
        plan: user.plan,
        githubUsername: user.github_username,
        githubConnected: Boolean(user.github_access_token),
      }}
      notifications={serializedNotifications}
      apiKeys={serializedApiKeys}
      webhooks={serializedWebhooks}
      sessionExpiresAt={session?.expires_at ? session.expires_at.toISOString() : null}
    />
  );
}
