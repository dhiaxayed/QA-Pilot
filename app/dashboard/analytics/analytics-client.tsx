"use client";

import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  GitBranch,
  FlaskConical,
  AlertTriangle,
  CheckCircle2,
  Download,
} from "lucide-react";
import type { RepositoryWithStats } from "@/lib/repositories";
import type { DailyStats } from "@/lib/analytics";
import type { TestRunWithRepo } from "@/lib/tests";

type RepositoryClient = Omit<
  RepositoryWithStats,
  "created_at" | "updated_at" | "last_synced_at"
> & {
  created_at: string;
  updated_at: string;
  last_synced_at: string | null;
};

type TestRunClient = Omit<
  TestRunWithRepo,
  "created_at" | "started_at" | "completed_at"
> & {
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

export default function AnalyticsClient({
  repositories,
  dailyStats,
  flakyTests,
  recentRuns,
  testStats,
}: {
  repositories: RepositoryClient[];
  dailyStats: DailyStats[];
  flakyTests: Array<{
    test_id: string;
    file_path: string;
    test_file_path: string;
    repository_name: string;
    flaky_rate: number;
    total_runs: number;
  }>;
  recentRuns: TestRunClient[];
  testStats: {
    total_tests: number;
    passed_tests: number;
    failed_tests: number;
    total_coverage: number;
    tests_this_month: number;
  };
}) {
  const [timeRange, setTimeRange] = useState("30d");
  const [selectedRepo, setSelectedRepo] = useState("all");

  const overviewStats = [
    {
      name: "Avg Coverage",
      value: `${Math.round(testStats.total_coverage)}%`,
      change: `${testStats.tests_this_month} tests`,
      trend: "up",
      description: "last 30 days",
    },
    {
      name: "Total Tests",
      value: testStats.total_tests.toLocaleString(),
      change: `${testStats.tests_this_month}+`,
      trend: "up",
      description: "this month",
    },
    {
      name: "Flaky Tests",
      value: flakyTests.length.toString(),
      change: flakyTests.length > 0 ? "Needs attention" : "Stable",
      trend: flakyTests.length > 0 ? "down" : "up",
      description: "detected",
    },
    {
      name: "Test Success Rate",
      value: testStats.total_tests
        ? `${Math.round((testStats.passed_tests / testStats.total_tests) * 100)}%`
        : "0%",
      change: `${testStats.failed_tests} failed`,
      trend: testStats.failed_tests > 0 ? "down" : "up",
      description: "pass rate",
    },
  ];

  const coverageByRepo = useMemo(() => {
    const list = repositories.map((repo) => ({
      name: repo.full_name,
      coverage: Math.round(repo.coverage_percentage || 0),
      tests: repo.total_tests,
    }));
    if (selectedRepo === "all") return list;
    return list.filter((repo) => repo.name === selectedRepo);
  }, [repositories, selectedRepo]);

  const coverageTrend = useMemo(() => {
    const rangeMap: Record<string, number> = {
      "7d": 7,
      "30d": 30,
      "90d": 90,
      "1y": 365,
    };
    const days = rangeMap[timeRange] || 30;
    return dailyStats.slice(-days);
  }, [dailyStats, timeRange]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your test coverage, trends, and quality metrics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedRepo} onValueChange={setSelectedRepo}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All repositories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All repositories</SelectItem>
              {repositories.map((repo) => (
                <SelectItem key={repo.id} value={repo.full_name}>
                  {repo.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overviewStats.map((stat) => (
          <Card key={stat.name}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{stat.name}</p>
                <div
                  className={`flex items-center gap-1 text-xs font-medium ${
                    stat.trend === "up"
                      ? "text-primary"
                      : "text-destructive"
                  }`}
                >
                  {stat.trend === "up" ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {stat.change}
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold text-foreground">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Coverage Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {coverageTrend.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No coverage data yet.
              </p>
            ) : (
              <div className="flex h-64 items-end gap-4">
                {coverageTrend.map((point) => (
                  <div
                    key={point.date}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <div
                      className="w-full rounded-t bg-primary transition-all hover:bg-primary/80"
                      style={{ height: `${point.coverage_avg * 2.5}px` }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {new Date(point.date).toLocaleDateString()}
                    </span>
                    <span className="text-xs font-medium text-foreground">
                      {Math.round(point.coverage_avg)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              Coverage by Repo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {coverageByRepo.map((repo) => (
                <div key={repo.name} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate text-foreground">{repo.name}</span>
                    <span className="font-medium text-foreground">
                      {repo.coverage}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full transition-all ${
                        repo.coverage >= 80
                          ? "bg-primary"
                          : repo.coverage >= 60
                            ? "bg-warning"
                            : "bg-destructive"
                      }`}
                      style={{ width: `${repo.coverage}%` }}
                    />
                  </div>
                </div>
              ))}
              {coverageByRepo.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No repositories connected yet.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="runs" className="space-y-4">
        <TabsList>
          <TabsTrigger value="runs">Recent Runs</TabsTrigger>
          <TabsTrigger value="flaky">
            Flaky Tests
            {flakyTests.length > 0 && (
              <Badge className="ml-2 bg-warning/10 text-warning">
                {flakyTests.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="runs">
          <Card>
            <CardHeader>
              <CardTitle>Recent Test Runs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentRuns.map((run) => (
                  <div
                    key={run.id}
                    className="flex flex-col gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                        <FlaskConical className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">
                          {run.repository_full_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(run.created_at), {
                            addSuffix: true,
                          })}{" "}
                          - Duration: {run.duration_ms ? `${Math.round(run.duration_ms / 1000)}s` : "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        <span className="text-sm text-foreground">
                          {run.passed_tests} passed
                        </span>
                      </div>
                      {run.failed_tests > 0 && (
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-destructive" />
                          <span className="text-sm text-foreground">
                            {run.failed_tests} failed
                          </span>
                        </div>
                      )}
                      <Badge
                        className={
                          run.failed_tests === 0
                            ? "bg-primary/10 text-primary"
                            : "bg-warning/10 text-warning"
                        }
                      >
                        {run.total_tests
                          ? Math.round((run.passed_tests / run.total_tests) * 100)
                          : 0}
                        % pass rate
                      </Badge>
                    </div>
                  </div>
                ))}
                {recentRuns.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No recent runs available.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="flaky">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-warning" />
                Flaky Tests Detected
              </CardTitle>
            </CardHeader>
            <CardContent>
              {flakyTests.length > 0 ? (
                <div className="space-y-4">
                  {flakyTests.map((test) => (
                    <div
                      key={test.test_id}
                      className="flex flex-col gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
                          <AlertTriangle className="h-5 w-5 text-warning" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            {test.test_file_path || test.file_path}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {test.repository_name}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Total runs: {test.total_runs}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-medium text-foreground">
                            {Math.round(test.flaky_rate * 100)}% flaky rate
                          </p>
                        </div>
                        <Button variant="outline" size="sm">
                          Review
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12">
                  <CheckCircle2 className="h-12 w-12 text-primary" />
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    No flaky tests detected
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Your test suite is stable and reliable
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
