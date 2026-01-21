"use client";

import { format } from "date-fns";
import {
  CreditCard,
  Check,
  Download,
  Zap,
  Building2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Subscription, Invoice } from "@/lib/billing";

const planIcons = {
  free: Sparkles,
  pro: Zap,
  team: Building2,
};

type SubscriptionClient = Omit<
  Subscription,
  "current_period_start" | "current_period_end" | "created_at" | "updated_at"
> & {
  current_period_start: string;
  current_period_end: string;
  created_at: string;
  updated_at: string;
};

type InvoiceClient = Omit<Invoice, "created_at"> & { created_at: string };

export default function BillingClient({
  subscription,
  usage,
  invoices,
  repositoriesCount,
  plan,
  planLimits,
  planPrices,
}: {
  subscription: SubscriptionClient | null;
  usage: { tests_generated: number; api_calls: number };
  invoices: InvoiceClient[];
  repositoriesCount: number;
  plan: keyof typeof planLimits;
  planLimits: Record<
    string,
    {
      repositories: number;
      tests_per_month: number;
      team_members: number;
      features: string[];
    }
  >;
  planPrices: Record<string, number>;
}) {
  const currentPlan = plan;
  const limits = planLimits[currentPlan];
  const price = planPrices[currentPlan];
  const nextBillingDate = subscription?.current_period_end
    ? format(new Date(subscription.current_period_end), "MMMM d, yyyy")
    : "N/A";

  const testsLimit = limits.tests_per_month;
  const repoLimit = limits.repositories;

  const usageTestsPercent =
    testsLimit > 0 ? Math.min((usage.tests_generated / testsLimit) * 100, 100) : 0;
  const usageRepoPercent =
    repoLimit > 0 ? Math.min((repositoriesCount / repoLimit) * 100, 100) : 0;
  const usageApiPercent =
    planLimits[plan].tests_per_month > 0
      ? Math.min((usage.api_calls / (planLimits[plan].tests_per_month * 50)) * 100, 100)
      : 0;

  const plans = (Object.keys(planLimits) as Array<keyof typeof planLimits>).map(
    (key) => ({
      id: key,
      name: key[0].toUpperCase() + key.slice(1),
      price: planPrices[key],
      description:
        key === "free"
          ? "For individual developers getting started"
          : key === "pro"
            ? "For professional developers and small teams"
            : "For growing teams that need collaboration",
      features: planLimits[key].features,
      icon: planIcons[key],
      popular: key === "pro",
    })
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          Billing & Plans
        </h1>
        <p className="text-muted-foreground">
          Manage your subscription and billing information
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Current Plan</CardTitle>
              <CardDescription>
                You are currently on the {currentPlan} plan
              </CardDescription>
            </div>
            <Badge className="bg-primary/20 text-primary border-0 text-sm px-3 py-1">
              {currentPlan.toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-bold text-foreground">${price}</span>
            <span className="text-muted-foreground">/month</span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Tests Generated</span>
                <span className="text-foreground font-medium">
                  {usage.tests_generated} /{" "}
                  {testsLimit === -1 ? "Unlimited" : testsLimit}
                </span>
              </div>
              <Progress value={usageTestsPercent} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Repositories</span>
                <span className="text-foreground font-medium">
                  {repositoriesCount} /{" "}
                  {repoLimit === -1 ? "Unlimited" : repoLimit}
                </span>
              </div>
              <Progress value={usageRepoPercent} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">API Calls</span>
                <span className="text-foreground font-medium">
                  {usage.api_calls.toLocaleString()}
                </span>
              </div>
              <Progress value={usageApiPercent} className="h-2" />
            </div>
          </div>

          <Separator className="bg-border" />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Next billing date</p>
              <p className="font-medium text-foreground">{nextBillingDate}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline">Cancel Subscription</Button>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>Upgrade Plan</Button>
                </DialogTrigger>
                <DialogContent className="bg-card border-border max-w-3xl">
                  <DialogHeader>
                    <DialogTitle>Choose Your Plan</DialogTitle>
                    <DialogDescription>
                      Select the plan that best fits your needs
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 md:grid-cols-3 py-4">
                    {plans.map((planOption) => {
                      const Icon = planOption.icon;
                      return (
                        <div
                          key={planOption.id}
                          className={`relative rounded-lg border p-4 ${
                            planOption.popular
                              ? "border-primary bg-primary/5"
                              : "border-border bg-secondary/50"
                          }`}
                        >
                          {planOption.popular && (
                            <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground">
                              Popular
                            </Badge>
                          )}
                          <div className="mb-4 flex items-center gap-2">
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                                planOption.popular
                                  ? "bg-primary/20"
                                  : "bg-secondary"
                              }`}
                            >
                              <Icon
                                className={`h-5 w-5 ${
                                  planOption.popular
                                    ? "text-primary"
                                    : "text-muted-foreground"
                                }`}
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">
                                {planOption.name}
                              </p>
                            </div>
                          </div>
                          <div className="mb-4">
                            <span className="text-3xl font-bold text-foreground">
                              ${planOption.price}
                            </span>
                            <span className="text-muted-foreground">/mo</span>
                          </div>
                          <p className="mb-4 text-sm text-muted-foreground">
                            {planOption.description}
                          </p>
                          <ul className="mb-4 space-y-2">
                            {planOption.features.map((feature) => (
                              <li
                                key={feature}
                                className="flex items-center gap-2 text-sm text-foreground"
                              >
                                <Check className="h-4 w-4 text-primary" />
                                {feature}
                              </li>
                            ))}
                          </ul>
                          <Button
                            className="w-full"
                            variant={
                              currentPlan === planOption.id
                                ? "secondary"
                                : "default"
                            }
                            disabled={currentPlan === planOption.id}
                          >
                            {currentPlan === planOption.id
                              ? "Current Plan"
                              : "Select Plan"}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Payment Method</CardTitle>
          <CardDescription>Manage your payment information</CardDescription>
        </CardHeader>
        <CardContent>
          {subscription?.stripe_customer_id ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-16 items-center justify-center rounded-lg border border-border bg-secondary">
                  <CreditCard className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-medium text-foreground">
                    Card on file
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Managed in Stripe
                  </p>
                </div>
              </div>
              <Button variant="outline">Update</Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No payment method on file.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Billing History</CardTitle>
          <CardDescription>
            View and download past invoices
          </CardDescription>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No invoices available.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground">Invoice</TableHead>
                  <TableHead className="text-muted-foreground">Date</TableHead>
                  <TableHead className="text-muted-foreground">Amount</TableHead>
                  <TableHead className="text-muted-foreground">Status</TableHead>
                  <TableHead className="text-right text-muted-foreground">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => (
                  <TableRow key={invoice.id} className="border-border">
                    <TableCell className="font-medium text-foreground">
                      {invoice.stripe_invoice_id || invoice.id}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(invoice.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-foreground">
                      ${(invoice.amount_cents / 100).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="border-primary/30 text-primary"
                      >
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {invoice.invoice_pdf_url ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-2"
                          asChild
                        >
                          <a href={invoice.invoice_pdf_url} target="_blank" rel="noopener noreferrer">
                            <Download className="h-4 w-4" />
                            Download
                          </a>
                        </Button>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          N/A
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
