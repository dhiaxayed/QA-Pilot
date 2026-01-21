import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import {
  GitBranch,
  FlaskConical,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  GitPullRequest,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { requireAuth } from "@/lib/auth";
import { getUserRepositories } from "@/lib/repositories";
import { getUserTestStats } from "@/lib/tests";
import { getUserActivity } from "@/lib/analytics";

export default async function DashboardPage() {
  const user = await requireAuth();
  const [repositories, stats, activity] = await Promise.all([
    getUserRepositories(user.id),
    getUserTestStats(user.id),
    getUserActivity(user.id, 5),
  ]);

  const topRepos = [...repositories]
    .sort((a, b) => (b.coverage_percentage || 0) - (a.coverage_percentage || 0))
    .slice(0, 4);

  const dashboardStats = [
    {
      name: "Connected Repos",
      value: repositories.length.toString(),
      change: `${repositories.filter((repo) => repo.status === "active").length} active`,
      icon: GitBranch,
    },
    {
      name: "Tests Generated",
      value: stats.total_tests.toLocaleString(),
      change: `${stats.tests_this_month} this month`,
      icon: FlaskConical,
    },
    {
      name: "Avg Coverage",
      value: `${Math.round(stats.total_coverage)}%`,
      change: `${stats.passed_tests} passing`,
      icon: TrendingUp,
    },
    {
      name: "Open Issues",
      value: stats.failed_tests.toString(),
      change: stats.failed_tests > 0 ? "Failing tests" : "No failures",
      icon: AlertCircle,
    },
  ];
  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Overview of your test generation and coverage metrics
          </p>
        </div>
        <Link href="/dashboard/repositories/connect">
          <Button className="gap-2">
            <GitBranch className="h-4 w-4" />
            Connect Repository
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {dashboardStats.map((stat) => (
          <Card key={stat.name}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.name}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground">{stat.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Link
              href="/dashboard/analytics"
              className="text-sm text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activity.map((entry) => {
                const status =
                  entry.action.includes("failed") || entry.action.includes("error")
                    ? "warning"
                    : entry.action.includes("running")
                      ? "pending"
                      : "success";
                return (
                <div
                  key={entry.id}
                  className="flex items-center gap-4 rounded-lg border border-border p-3"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      status === "success"
                        ? "bg-primary/10 text-primary"
                        : status === "warning"
                          ? "bg-warning/10 text-warning"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {status === "success" ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : status === "warning" ? (
                      <AlertCircle className="h-5 w-5" />
                    ) : (
                      <Clock className="h-5 w-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {entry.repository_name || "Account"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {entry.description}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(entry.created_at), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
                );
              })}
              {activity.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No recent activity yet.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top Repositories */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Top Repositories</CardTitle>
            <Link
              href="/dashboard/repositories"
              className="text-sm text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topRepos.map((repo) => (
                <Link
                  key={repo.name}
                  href={`/dashboard/repositories/${repo.id}`}
                  className="flex items-center gap-4 rounded-lg border border-border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <GitBranch className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {repo.full_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {repo.total_tests} tests
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge
                      variant={(repo.coverage_percentage || 0) >= 80 ? "default" : "secondary"}
                      className={
                        (repo.coverage_percentage || 0) >= 80
                          ? "bg-primary/10 text-primary hover:bg-primary/20"
                          : ""
                      }
                    >
                      {Math.round(repo.coverage_percentage || 0)}%
                    </Badge>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {repo.status === "active" ? "Active" : repo.status}
                    </p>
                  </div>
                </Link>
              ))}
              {topRepos.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Connect a repository to see insights.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/dashboard/tests/generate"
              className="flex items-center gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <FlaskConical className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">Generate Tests</p>
                <p className="text-sm text-muted-foreground">
                  Run AI analysis
                </p>
              </div>
              <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" />
            </Link>

            <Link
              href="/dashboard/repositories/connect"
              className="flex items-center gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <GitBranch className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">Connect Repo</p>
                <p className="text-sm text-muted-foreground">
                  Add new repository
                </p>
              </div>
              <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" />
            </Link>

            <Link
              href="/dashboard/analytics"
              className="flex items-center gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">View Analytics</p>
                <p className="text-sm text-muted-foreground">
                  Coverage reports
                </p>
              </div>
              <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" />
            </Link>

            <Link
              href="/dashboard/tests"
              className="flex items-center gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <GitPullRequest className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">View PRs</p>
                <p className="text-sm text-muted-foreground">
                  Pending merges
                </p>
              </div>
              <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
