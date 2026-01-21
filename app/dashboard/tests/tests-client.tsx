"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FlaskConical,
  Plus,
  GitPullRequest,
  CheckCircle2,
  XCircle,
  Clock,
  MoreVertical,
  Eye,
  GitBranch,
  AlertCircle,
  FileCode,
  Download,
  Copy,
  Check,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TestRunWithRepo, TestWithRepo } from "@/lib/tests";

function formatDuration(ms?: number | null) {
  if (!ms) return "N/A";
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

type TestRunClient = Omit<
  TestRunWithRepo,
  "created_at" | "started_at" | "completed_at"
> & {
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
};

type TestClient = Omit<TestWithRepo, "created_at" | "updated_at"> & {
  created_at: string;
  updated_at: string;
};

export default function TestsClient({
  stats,
  recentRuns,
  pendingTests,
  allTests,
}: {
  stats: {
    total_tests: number;
    passed_tests: number;
    failed_tests: number;
    total_coverage: number;
    tests_this_month: number;
  };
  recentRuns: TestRunClient[];
  pendingTests: TestClient[];
  allTests: TestClient[];
}) {
  const [activeTab, setActiveTab] = useState("tests");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const passRate = stats.total_tests
    ? Math.round((stats.passed_tests / stats.total_tests) * 100)
    : 0;

  const downloadAllTests = () => {
    if (allTests.length === 0) return;
    
    // Create a zip-like structure as a single text file
    let content = "// Generated Tests Bundle\n// Created by SaaS Test Generator\n\n";
    allTests.forEach((test, index) => {
      content += `// ============================================\n`;
      content += `// File ${index + 1}: ${test.test_file_path}\n`;
      content += `// Source: ${test.file_path}\n`;
      content += `// Repository: ${test.repository_full_name}\n`;
      content += `// ============================================\n\n`;
      content += test.test_code;
      content += "\n\n";
    });
    
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "generated-tests-bundle.ts";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "passed":
        return <Badge className="bg-primary/10 text-primary"><CheckCircle2 className="mr-1 h-3 w-3" />Passed</Badge>;
      case "failed":
        return <Badge className="bg-destructive/10 text-destructive"><XCircle className="mr-1 h-3 w-3" />Failed</Badge>;
      default:
        return <Badge className="bg-warning/10 text-warning"><Clock className="mr-1 h-3 w-3" />Pending</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Test Generation
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate tests for your repositories and manage runs
          </p>
        </div>
        <Link href="/dashboard/tests/generate">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Generate Tests
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <FlaskConical className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {stats.total_tests.toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground">
                  Total Tests Generated
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <GitPullRequest className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {stats.tests_this_month.toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground">
                  Tests This Month
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <CheckCircle2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {passRate}%
                </p>
                <p className="text-sm text-muted-foreground">Pass Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="tests">
            All Tests
            {allTests.length > 0 && (
              <Badge className="ml-2 bg-primary/10 text-primary">
                {allTests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="runs">Test Runs</TabsTrigger>
          <TabsTrigger value="pending">
            Pending
            {pendingTests.length > 0 && (
              <Badge className="ml-2 bg-warning/10 text-warning">
                {pendingTests.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tests" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Generated Tests</CardTitle>
              {allTests.length > 0 && (
                <Button variant="outline" size="sm" onClick={downloadAllTests}>
                  <Download className="mr-2 h-4 w-4" />
                  Download All
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {allTests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <FileCode className="h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    No tests generated yet
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Connect a repository and generate tests to get started
                  </p>
                  <Link href="/dashboard/repositories">
                    <Button className="mt-4">
                      Go to Repositories
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {allTests.map((test) => (
                    <div
                      key={test.id}
                      className="flex flex-col gap-4 rounded-lg border border-border p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <FileCode className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-foreground">
                              {test.test_file_path}
                            </span>
                            {getStatusBadge(test.status)}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            Source: {test.file_path}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <GitBranch className="h-3 w-3" />
                              {test.repository_full_name}
                            </span>
                            <span>Type: {test.test_type}</span>
                            <span>
                              {formatDistanceToNow(new Date(test.created_at), {
                                addSuffix: true,
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href={`/dashboard/tests/${test.id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="runs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Test Runs</CardTitle>
            </CardHeader>
            <CardContent>
              {recentRuns.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Clock className="h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    No test runs yet
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Generate tests to see your first run
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentRuns.map((run) => (
                    <div
                      key={run.id}
                      className="flex flex-col gap-4 rounded-lg border border-border p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                            run.status === "completed"
                              ? "bg-primary/10 text-primary"
                              : run.status === "running" || run.status === "pending"
                                ? "bg-muted text-muted-foreground"
                                : "bg-destructive/10 text-destructive"
                          }`}
                        >
                          {run.status === "completed" ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : run.status === "running" || run.status === "pending" ? (
                            <Clock className="h-5 w-5 animate-pulse" />
                          ) : (
                            <XCircle className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">
                              {run.repository_full_name}
                            </span>
                            {run.branch && (
                              <Badge variant="outline" className="font-mono text-xs">
                                <GitBranch className="mr-1 h-3 w-3" />
                                {run.branch}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                            <span>{run.total_tests} tests</span>
                            <span>Duration: {formatDuration(run.duration_ms)}</span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Started{" "}
                            {formatDistanceToNow(new Date(run.created_at), {
                              addSuffix: true,
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge
                          className={
                            run.status !== "completed"
                              ? "bg-muted text-muted-foreground"
                              : run.failed_tests === 0
                                ? "bg-primary/10 text-primary"
                                : "bg-warning/10 text-warning"
                          }
                        >
                          {run.status === "completed"
                            ? run.failed_tests === 0
                              ? "All passing"
                              : `${run.failed_tests} failed`
                            : run.status === "running"
                              ? "Running"
                              : "Pending"}
                        </Badge>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/dashboard/tests`}>
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Tests</CardTitle>
            </CardHeader>
            <CardContent>
              {pendingTests.length > 0 ? (
                <div className="space-y-4">
                  {pendingTests.map((test) => (
                    <div
                      key={test.id}
                      className="flex flex-col gap-4 rounded-lg border border-border p-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
                          <AlertCircle className="h-5 w-5 text-warning" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">
                              {test.test_file_path}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {test.repository_full_name}
                          </p>
                          <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
                            <span>{test.test_type} tests</span>
                            <span>
                              Created{" "}
                              {formatDistanceToNow(new Date(test.created_at), {
                                addSuffix: true,
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href={`/dashboard/tests/${test.id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="mr-2 h-4 w-4" />
                            View Test
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12">
                  <GitPullRequest className="h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold text-foreground">
                    No pending tests
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Your generated tests have been processed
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
