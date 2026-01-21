import { query, queryOne } from "./db";

export interface Subscription {
  id: string;
  user_id: string;
  plan: string;
  status: "active" | "canceled" | "past_due" | "trialing";
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  current_period_start: Date;
  current_period_end: Date;
  cancel_at_period_end: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Invoice {
  id: string;
  user_id: string;
  stripe_invoice_id: string | null;
  amount_cents: number;
  currency: string;
  status: "draft" | "open" | "paid" | "void" | "uncollectible";
  invoice_pdf_url: string | null;
  created_at: Date;
}

export interface UsageRecord {
  id: string;
  user_id: string;
  metric: string;
  quantity: number;
  recorded_at: Date;
}

export const PLAN_LIMITS = {
  free: {
    repositories: 2,
    tests_per_month: 100,
    team_members: 1,
    features: ["Basic test generation", "GitHub integration", "Community support"],
  },
  pro: {
    repositories: 10,
    tests_per_month: 1000,
    team_members: 1,
    features: [
      "Advanced AI models",
      "Priority test generation",
      "Coverage reports",
      "PR comments",
      "Email support",
    ],
  },
  team: {
    repositories: -1, // unlimited
    tests_per_month: 10000,
    team_members: 10,
    features: [
      "Everything in Pro",
      "Team collaboration",
      "Custom rules",
      "API access",
      "Priority support",
      "SSO",
    ],
  },
};

export const PLAN_PRICES = {
  free: 0,
  pro: 29,
  team: 99,
};

// Get user subscription
export async function getUserSubscription(
  userId: string
): Promise<Subscription | null> {
  return queryOne<Subscription>(
    `SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
}

// Create or update subscription
export async function upsertSubscription(
  userId: string,
  data: Partial<Subscription>
): Promise<Subscription> {
  const existing = await getUserSubscription(userId);

  if (existing) {
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && key !== "id" && key !== "user_id") {
        updates.push(`${key} = $${paramIndex++}`);
        values.push(value);
      }
    }

    updates.push(`updated_at = NOW()`);
    values.push(existing.id);

    const updated = await queryOne<Subscription>(
      `UPDATE subscriptions SET ${updates.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    return updated!;
  } else {
    const subscription = await queryOne<Subscription>(
      `INSERT INTO subscriptions (user_id, plan, status, current_period_start, current_period_end)
       VALUES ($1, $2, $3, NOW(), NOW() + INTERVAL '1 month')
       RETURNING *`,
      [userId, data.plan || "free", data.status || "active"]
    );

    return subscription!;
  }
}

// Get user invoices
export async function getUserInvoices(userId: string): Promise<Invoice[]> {
  return query<Invoice>(
    `SELECT * FROM invoices WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
}

// Create invoice
export async function createInvoice(data: {
  user_id: string;
  amount_cents: number;
  currency?: string;
  status?: Invoice["status"];
  stripe_invoice_id?: string;
  invoice_pdf_url?: string;
}): Promise<Invoice> {
  const invoice = await queryOne<Invoice>(
    `INSERT INTO invoices (user_id, stripe_invoice_id, amount_cents, currency, status, invoice_pdf_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.user_id,
      data.stripe_invoice_id || null,
      data.amount_cents,
      data.currency || "usd",
      data.status || "paid",
      data.invoice_pdf_url || null,
    ]
  );

  return invoice!;
}

// Record usage
export async function recordUsage(
  userId: string,
  metric: string,
  quantity: number = 1
): Promise<void> {
  await query(
    `INSERT INTO usage_records (user_id, metric, quantity) VALUES ($1, $2, $3)`,
    [userId, metric, quantity]
  );
}

// Get usage for current period
export async function getCurrentPeriodUsage(
  userId: string
): Promise<{ tests_generated: number; api_calls: number }> {
  const subscription = await getUserSubscription(userId);
  const periodStart = subscription?.current_period_start || new Date();

  const usage = await queryOne<{ tests_generated: number; api_calls: number }>(
    `SELECT 
      COALESCE(SUM(quantity) FILTER (WHERE metric = 'test_generation'), 0)::int as tests_generated,
      COALESCE(SUM(quantity) FILTER (WHERE metric = 'api_call'), 0)::int as api_calls
     FROM usage_records
     WHERE user_id = $1 AND recorded_at >= $2`,
    [userId, periodStart]
  );

  return usage || { tests_generated: 0, api_calls: 0 };
}

// Check if user is within plan limits
export async function checkPlanLimits(
  userId: string
): Promise<{ canGenerateTests: boolean; canAddRepository: boolean; reason?: string }> {
  const subscription = await getUserSubscription(userId);
  const plan = (subscription?.plan || "free") as keyof typeof PLAN_LIMITS;
  const limits = PLAN_LIMITS[plan];

  const usage = await getCurrentPeriodUsage(userId);
  const repoCount = await queryOne<{ count: number }>(
    `SELECT COUNT(*)::int as count FROM repositories WHERE user_id = $1`,
    [userId]
  );

  const canGenerateTests =
    limits.tests_per_month === -1 || usage.tests_generated < limits.tests_per_month;
  const canAddRepository =
    limits.repositories === -1 || (repoCount?.count || 0) < limits.repositories;

  return {
    canGenerateTests,
    canAddRepository,
    reason: !canGenerateTests
      ? `Monthly test limit reached (${limits.tests_per_month})`
      : !canAddRepository
        ? `Repository limit reached (${limits.repositories})`
        : undefined,
  };
}
