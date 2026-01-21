import { createHash, randomBytes } from "node:crypto";
import { query, queryOne } from "./db";

export interface NotificationSettings {
  user_id: string;
  email_test_complete: boolean;
  email_coverage_drops: boolean;
  email_weekly_digest: boolean;
  slack_test_complete: boolean;
  slack_coverage_drops: boolean;
  pr_comments: boolean;
  updated_at: Date;
}

export async function getNotificationSettings(
  userId: string
): Promise<NotificationSettings> {
  const settings = await queryOne<NotificationSettings>(
    `SELECT * FROM notification_settings WHERE user_id = $1`,
    [userId]
  );

  if (settings) {
    return settings;
  }

  const created = await queryOne<NotificationSettings>(
    `INSERT INTO notification_settings (user_id)
     VALUES ($1)
     RETURNING *`,
    [userId]
  );

  return created!;
}

export async function updateNotificationSettings(
  userId: string,
  data: Partial<Omit<NotificationSettings, "user_id" | "updated_at">>
): Promise<NotificationSettings> {
  const updates: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      updates.push(`${key} = $${paramIndex++}`);
      values.push(value);
    }
  }

  updates.push(`updated_at = NOW()`);
  values.push(userId);

  const updated = await queryOne<NotificationSettings>(
    `UPDATE notification_settings
     SET ${updates.join(", ")}
     WHERE user_id = $${paramIndex}
     RETURNING *`,
    values
  );

  return updated!;
}

export interface ApiKey {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  last_used_at: Date | null;
  created_at: Date;
}

export async function getApiKeys(userId: string): Promise<ApiKey[]> {
  return query<ApiKey>(
    `SELECT id, user_id, name, key_prefix, last_used_at, created_at
     FROM api_keys
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );
}

export async function createApiKey(
  userId: string,
  name: string
): Promise<{ apiKey: ApiKey; plainTextKey: string }> {
  const rawKey = `tpak_${randomBytes(32).toString("hex")}`;
  const keyPrefix = rawKey.slice(0, 12);
  const hash = createHash("sha256").update(rawKey).digest("hex");

  const apiKey = await queryOne<ApiKey>(
    `INSERT INTO api_keys (user_id, name, key_hash, key_prefix)
     VALUES ($1, $2, $3, $4)
     RETURNING id, user_id, name, key_prefix, last_used_at, created_at`,
    [userId, name, hash, keyPrefix]
  );

  return { apiKey: apiKey!, plainTextKey: rawKey };
}

export async function revokeApiKey(
  userId: string,
  apiKeyId: string
): Promise<void> {
  await query(
    `DELETE FROM api_keys WHERE id = $1 AND user_id = $2`,
    [apiKeyId, userId]
  );
}

export interface Webhook {
  id: string;
  user_id: string;
  url: string;
  events: string[];
  status: "active" | "disabled";
  created_at: Date;
}

export async function getWebhooks(userId: string): Promise<Webhook[]> {
  return query<Webhook>(
    `SELECT * FROM webhooks WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
}

export async function createWebhook(
  userId: string,
  data: { url: string; events: string[] }
): Promise<Webhook> {
  const webhook = await queryOne<Webhook>(
    `INSERT INTO webhooks (user_id, url, events)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [userId, data.url, data.events]
  );

  return webhook!;
}

export async function deleteWebhook(
  userId: string,
  webhookId: string
): Promise<void> {
  await query(
    `DELETE FROM webhooks WHERE id = $1 AND user_id = $2`,
    [webhookId, userId]
  );
}
