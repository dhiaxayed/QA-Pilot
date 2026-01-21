"use client";

import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  TrendingUp,
  FileCode,
  Copy,
  Download,
  ChevronDown,
  ChevronRight,
  Info,
  Zap,
  Target,
  BarChart3,
  Lightbulb,
  Play,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { TestReport } from "@/lib/test-runner";

interface TestReportViewProps {
  report: TestReport;
  onRerun?: () => void;
  isRunning?: boolean;
}

export default function TestReportView({ report, onRerun, isRunning }: TestReportViewProps) {
  const [openSuites, setOpenSuites] = useState<string[]>([report.suites[0]?.name || ""]);
  const [summaryCopied, setSummaryCopied] = useState(false);

  const toggleSuite = (name: string) => {
    setOpenSuites((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "passed":
        return "text-emerald-500";
      case "failed":
        return "text-red-500";
      case "skipped":
        return "text-yellow-500";
      default:
        return "text-muted-foreground";
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case "passed":
        return "bg-emerald-500/10";
      case "failed":
        return "bg-red-500/10";
      case "skipped":
        return "bg-yellow-500/10";
      default:
        return "bg-muted";
    }
  };

  const getIssueIcon = (type: string) => {
    switch (type) {
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />;
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getGateIcon = (status: string) => {
    switch (status) {
      case "pass":
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case "fail":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStabilityTone = () => {
    if (report.stability.score >= 80) return "text-emerald-500 bg-emerald-500/10";
    if (report.stability.score >= 60) return "text-yellow-500 bg-yellow-500/10";
    return "text-red-500 bg-red-500/10";
  };

  const handleCopySummary = async () => {
    const summaryLines = [
      "QA Test Report",
      `Pass rate: ${report.summary.passRate}%`,
      `Tests: ${report.summary.totalTests} total, ${report.summary.passedTests} passed, ${report.summary.failedTests} failed, ${report.summary.skippedTests} skipped`,
      `Duration: ${report.summary.totalDuration}ms`,
      `Quality score: ${report.codeQuality.score}`,
      `Stability score: ${report.stability.score}`,
    ];

    if (report.coverageGaps.length > 0) {
      summaryLines.push(`Coverage gaps: ${report.coverageGaps.slice(0, 3).join("; ")}`);
    }

    if (report.recommendations.length > 0) {
      summaryLines.push(`Recommendations: ${report.recommendations.slice(0, 3).join("; ")}`);
    }

    try {
      await navigator.clipboard.writeText(summaryLines.join("\n"));
      setSummaryCopied(true);
      setTimeout(() => setSummaryCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy summary:", error);
    }
  };

  const handleDownloadReport = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `test-report-${report.id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header with Run Button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Test Report</h2>
          <p className="text-sm text-muted-foreground">
            Generated on {new Date(report.timestamp).toLocaleString()}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCopySummary}>
            {summaryCopied ? (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-500" />
                Summary Copied
              </>
            ) : (
              <>
                <Copy className="mr-2 h-4 w-4" />
                Copy Summary
              </>
            )}
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadReport}>
            <Download className="mr-2 h-4 w-4" />
            Download JSON
          </Button>
          {onRerun && (
            <Button onClick={onRerun} disabled={isRunning}>
              {isRunning ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Re-run Tests
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className={report.summary.passRate >= 80 ? "border-emerald-500/50" : report.summary.passRate >= 50 ? "border-yellow-500/50" : "border-red-500/50"}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${report.summary.passRate >= 80 ? "bg-emerald-500/10" : report.summary.passRate >= 50 ? "bg-yellow-500/10" : "bg-red-500/10"}`}>
                <Target className={`h-6 w-6 ${report.summary.passRate >= 80 ? "text-emerald-500" : report.summary.passRate >= 50 ? "text-yellow-500" : "text-red-500"}`} />
              </div>
              <div>
                <p className="text-3xl font-bold text-foreground">{report.summary.passRate}%</p>
                <p className="text-sm text-muted-foreground">Pass Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-500/10">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-3xl font-bold text-foreground">{report.summary.passedTests}</p>
                <p className="text-sm text-muted-foreground">Passed</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-500/10">
                <XCircle className="h-6 w-6 text-red-500" />
              </div>
              <div>
                <p className="text-3xl font-bold text-foreground">{report.summary.failedTests}</p>
                <p className="text-sm text-muted-foreground">Failed</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                <Clock className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-3xl font-bold text-foreground">{report.summary.totalDuration}ms</p>
                <p className="text-sm text-muted-foreground">Duration</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stability & Quality Gates */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Stability & Flakiness
            </CardTitle>
            <CardDescription>Signals that impact test reliability</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-lg ${getStabilityTone()}`}
              >
                <span className="text-lg font-bold">{report.stability.score}</span>
              </div>
              <div>
                <p className="font-medium">
                  {report.stability.score >= 80
                    ? "Stable"
                    : report.stability.score >= 60
                      ? "Watch list"
                      : "Needs attention"}
                </p>
                <p className="text-sm text-muted-foreground">Stability score</p>
              </div>
            </div>
            {report.stability.signals.length > 0 ? (
              <div className="space-y-2">
                {report.stability.signals.map((signal, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-sm">
                    {signal.type === "risk" ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 text-yellow-500" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4 text-blue-500" />
                    )}
                    <span>{signal.message}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No instability signals detected.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Quality Gates
            </CardTitle>
            <CardDescription>Checklist for production-ready tests</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              {report.qualityGates.map((gate, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border border-border p-3"
                >
                  {getGateIcon(gate.status)}
                  <div>
                    <p className="text-sm font-medium">{gate.label}</p>
                    {gate.details && (
                      <p className="text-xs text-muted-foreground">{gate.details}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Coverage Section */}
      {report.coverage && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Code Coverage
            </CardTitle>
            <CardDescription>Estimated coverage based on test analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Lines</span>
                  <span className="font-medium">{report.coverage.lines}%</span>
                </div>
                <Progress value={report.coverage.lines} className="h-2" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Functions</span>
                  <span className="font-medium">{report.coverage.functions}%</span>
                </div>
                <Progress value={report.coverage.functions} className="h-2" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Branches</span>
                  <span className="font-medium">{report.coverage.branches}%</span>
                </div>
                <Progress value={report.coverage.branches} className="h-2" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Statements</span>
                  <span className="font-medium">{report.coverage.statements}%</span>
                </div>
                <Progress value={report.coverage.statements} className="h-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Coverage Gaps */}
      {report.coverageGaps.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Coverage Gaps & Edge Cases
            </CardTitle>
            <CardDescription>Areas that likely need more tests</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {report.coverageGaps.map((gap, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <Target className="mt-0.5 h-4 w-4 text-primary" />
                  <span className="text-sm">{gap}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Test Suites */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCode className="h-5 w-5" />
            Test Suites
          </CardTitle>
          <CardDescription>
            {report.suites.length} suite(s), {report.summary.totalTests} tests
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {report.suites.map((suite) => (
            <Collapsible
              key={suite.name}
              open={openSuites.includes(suite.name)}
              onOpenChange={() => toggleSuite(suite.name)}
            >
              <CollapsibleTrigger asChild>
                <div className="flex cursor-pointer items-center justify-between rounded-lg border border-border p-4 hover:bg-muted/50">
                  <div className="flex items-center gap-3">
                    {openSuites.includes(suite.name) ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                    <span className="font-medium">{suite.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {suite.tests.length} tests
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-emerald-500">
                        {suite.tests.filter((t) => t.status === "passed").length} passed
                      </span>
                      {suite.tests.filter((t) => t.status === "failed").length > 0 && (
                        <span className="text-red-500">
                          {suite.tests.filter((t) => t.status === "failed").length} failed
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">{suite.duration}ms</span>
                  </div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 space-y-2 pl-7">
                {suite.tests.map((test, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between rounded-md p-3 ${getStatusBg(test.status)}`}
                  >
                    <div className="flex items-center gap-3">
                      {test.status === "passed" ? (
                        <CheckCircle2 className={`h-4 w-4 ${getStatusColor(test.status)}`} />
                      ) : test.status === "failed" ? (
                        <XCircle className={`h-4 w-4 ${getStatusColor(test.status)}`} />
                      ) : (
                        <Clock className={`h-4 w-4 ${getStatusColor(test.status)}`} />
                      )}
                      <div>
                        <p className="text-sm font-medium">{test.name}</p>
                        {test.errorMessage && (
                          <p className="mt-1 text-xs text-red-500">{test.errorMessage}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">{test.duration}ms</span>
                  </div>
                ))}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </CardContent>
      </Card>

      {/* Code Quality */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Code Quality Score
          </CardTitle>
          <CardDescription>Analysis of test code quality and best practices</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex items-center gap-4">
            <div
              className={`flex h-20 w-20 items-center justify-center rounded-full border-4 ${
                report.codeQuality.score >= 80
                  ? "border-emerald-500"
                  : report.codeQuality.score >= 50
                    ? "border-yellow-500"
                    : "border-red-500"
              }`}
            >
              <span className="text-2xl font-bold">{report.codeQuality.score}</span>
            </div>
            <div>
              <p className="font-medium">
                {report.codeQuality.score >= 80
                  ? "Excellent"
                  : report.codeQuality.score >= 50
                    ? "Good"
                    : "Needs Improvement"}
              </p>
              <p className="text-sm text-muted-foreground">
                {report.codeQuality.issues.length} issue(s) detected
              </p>
            </div>
          </div>

          {report.codeQuality.issues.length > 0 && (
            <div className="space-y-3">
              {report.codeQuality.issues.map((issue, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border border-border p-3"
                >
                  {getIssueIcon(issue.type)}
                  <div>
                    <p className="text-sm font-medium">{issue.message}</p>
                    {issue.suggestion && (
                      <p className="mt-1 text-xs text-muted-foreground">{issue.suggestion}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recommendations */}
      {report.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              Recommendations
            </CardTitle>
            <CardDescription>Suggestions to improve your test coverage</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {report.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <TrendingUp className="mt-0.5 h-4 w-4 text-primary" />
                  <span className="text-sm">{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
