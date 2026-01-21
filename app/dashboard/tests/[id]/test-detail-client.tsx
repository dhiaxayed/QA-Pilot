"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Copy,
  Check,
  Download,
  FileCode,
  Clock,
  GitBranch,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Play,
  Loader2,
  BarChart3,
  Code,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import TestReportView from "@/components/test-report-view";
import { generateTestReportAction } from "@/app/actions/tests";
import type { TestDetail } from "@/lib/tests";
import type { TestReport } from "@/lib/test-runner";

function getStatusIcon(status: string) {
  switch (status) {
    case "passed":
      return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
    case "failed":
      return <XCircle className="h-4 w-4 text-red-500" />;
    default:
      return <AlertCircle className="h-4 w-4 text-yellow-500" />;
  }
}

type TestDetailClientProps = Omit<TestDetail, "created_at" | "updated_at"> & {
  created_at: string;
  updated_at: string;
};

export default function TestDetailClient({
  test,
  sourceCode,
}: {
  test: TestDetailClientProps;
  sourceCode: string;
}) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("report");
  const [report, setReport] = useState<TestReport | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // Generate report on mount
  useEffect(() => {
    if (!report && !isGeneratingReport) {
      generateReport();
    }
  }, []);

  const generateReport = async () => {
    setIsGeneratingReport(true);
    try {
      const result = await generateTestReportAction(
        test.id,
        test.test_code,
        sourceCode,
        test.file_path
      );
      if (result.report) {
        setReport(result.report);
      }
    } catch (error) {
      console.error("Failed to generate report:", error);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleRerun = async () => {
    setIsRunning(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await generateReport();
    setIsRunning(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(test.test_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadTest = () => {
    const blob = new Blob([test.test_code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = test.test_file_path.split("/").pop() || "test.ts";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const statusLabel =
    test.status === "passed"
      ? "Passed"
      : test.status === "failed"
        ? "Failed"
        : "Pending";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/tests">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold text-foreground">
            {test.test_file_path}
          </h1>
          <p className="text-muted-foreground">
            Generated from {test.file_path}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2 bg-transparent" onClick={downloadTest}>
            <Download className="h-4 w-4" />
            Download
          </Button>
          <Link href={`/dashboard/repositories/${test.repository_id}`}>
            <Button className="gap-2">
              <GitBranch className="h-4 w-4" />
              View Repo
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-card border-border">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              {getStatusIcon(test.status)}
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{statusLabel}</p>
              <p className="text-sm text-muted-foreground">Status</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500/10">
              <FileCode className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {test.test_type.toUpperCase()}
              </p>
              <p className="text-sm text-muted-foreground">Test Type</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-500/10">
              <BarChart3 className="h-6 w-6 text-purple-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {report?.summary.passRate ?? "--"}%
              </p>
              <p className="text-sm text-muted-foreground">Pass Rate</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
              <Clock className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {report?.summary.totalDuration ?? "--"}ms
              </p>
              <p className="text-sm text-muted-foreground">Duration</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="report" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Test Report
          </TabsTrigger>
          <TabsTrigger value="code" className="gap-2">
            <Code className="h-4 w-4" />
            Test Code
          </TabsTrigger>
        </TabsList>

        <TabsContent value="report" className="space-y-4">
          {isGeneratingReport ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-lg font-medium">Generating Test Report...</p>
                <p className="text-sm text-muted-foreground">Analyzing test code and running simulations</p>
              </CardContent>
            </Card>
          ) : report ? (
            <TestReportView report={report} onRerun={handleRerun} isRunning={isRunning} />
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <AlertCircle className="h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-lg font-medium">No report available</p>
                <Button className="mt-4" onClick={generateReport}>
                  Generate Report
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="code">
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Generated Test Code</CardTitle>
                <CardDescription>
                  Review and copy the AI-generated test code
                </CardDescription>
              </div>
              <Button
                variant="outline"
                className="gap-2 bg-transparent"
                onClick={copyToClipboard}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Code
                  </>
                )}
              </Button>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                <pre className="rounded-lg bg-zinc-950 p-4 text-sm overflow-x-auto">
                  <code className="text-zinc-100 font-mono whitespace-pre">
                    {test.test_code}
                  </code>
                </pre>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
