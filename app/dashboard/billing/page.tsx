import { getCurrentUser } from "@/lib/auth";
import {
  getCurrentPeriodUsage,
  getUserInvoices,
  getUserSubscription,
  PLAN_LIMITS,
  PLAN_PRICES,
} from "@/lib/billing";
import { getUserRepositories } from "@/lib/repositories";
import { redirect } from "next/navigation";
import BillingClient from "./billing-client";

export default async function BillingPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [subscription, usage, invoices, repositories] = await Promise.all([
    getUserSubscription(user.id),
    getCurrentPeriodUsage(user.id),
    getUserInvoices(user.id),
    getUserRepositories(user.id),
  ]);

  const plan = (subscription?.plan || "free") as keyof typeof PLAN_LIMITS;

  const serializedSubscription = subscription
    ? {
        ...subscription,
        current_period_start: subscription.current_period_start.toISOString(),
        current_period_end: subscription.current_period_end.toISOString(),
        created_at: subscription.created_at.toISOString(),
        updated_at: subscription.updated_at.toISOString(),
      }
    : null;

  const serializedInvoices = invoices.map((invoice) => ({
    ...invoice,
    created_at: invoice.created_at.toISOString(),
  }));

  return (
    <BillingClient
      subscription={serializedSubscription}
      usage={usage}
      invoices={serializedInvoices}
      repositoriesCount={repositories.length}
      plan={plan}
      planLimits={PLAN_LIMITS}
      planPrices={PLAN_PRICES}
    />
  );
}
