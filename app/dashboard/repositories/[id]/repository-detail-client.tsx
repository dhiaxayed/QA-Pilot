"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  GitBranch,
  ExternalLink,
  RefreshCw,
  Settings,
  FlaskConical,
  FileCode,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  AlertCircle,
  Sparkles,
  Loader2,
} from "lucide-react";
import type { RepositoryWithStats } from "@/lib/repositories";
import type { GeneratedTest } from "@/lib/tests";
import type { CoverageReport } from "@/lib/analytics";
import { scanRepositoryAction, autoGenerateTestsAction } from "@/app/actions/tests";

const statusBadgeStyles: Record<string, string> = {
  active: "bg-primary/10 text-primary hover:bg-primary/20",
  syncing: "bg-muted text-muted-foreground",
  error: "bg-warning/10 text-warning hover:bg-warning/20",
  disconnected: "bg-secondary text-muted-foreground",
};

type RepositoryClient = Omit<
  RepositoryWithStats,
  "created_at" | "updated_at" | "last_synced_at"
> & {
  created_at: string;
  updated_at: string;
  last_synced_at: string | null;
};

type TestClient = Omit<GeneratedTest, "created_at" | "updated_at"> & {
  created_at: string;
  updated_at: string;
};

type CoverageClient = Omit<CoverageReport, "created_at"> & { created_at: string };

export default function RepositoryDetailClient({
  repository,
  recentTests,
  coverageHistory,
}: {
  repository: RepositoryClient;
  recentTests: TestClient[];
  coverageHistory: CoverageClient[];
}) {
  const router = useRouter();
  const [isScanning, setIsScanning] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [scannedFiles, setScannedFiles] = useState<Array<{ path: string; language: string }>>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [generationResult, setGenerationResult] = useState<{ success?: boolean; error?: string; count?: number } | null>(null);

  const handleScanAndGenerate = async () => {
    setIsScanning(true);
    setGenerationResult(null);
    
    try {
      // Step 1: Scan repository
      const scanResult = await scanRepositoryAction(repository.id);
      
      if (scanResult.error) {
        setGenerationResult({ error: scanResult.error });
        setIsScanning(false);
        return;
      }
      
      if (!scanResult.files || scanResult.files.length === 0) {
        setGenerationResult({ error: "No testable files found in repository" });
        setIsScanning(false);
        return;
      }
      
      setScannedFiles(scanResult.files);
      const filesToGenerate = scanResult.files.slice(0, 5).map(f => f.path);
      setSelectedFiles(filesToGenerate);
      setIsScanning(false);
      setIsGenerating(true);
      
      // Step 2: Auto-generate tests
      const genResult = await autoGenerateTestsAction(repository.id, filesToGenerate, "unit");
      
      if (genResult.error) {
        setGenerationResult({ error: genResult.error });
      } else if (genResult.generatedTests) {
        setGenerationResult({ 
          success: true, 
          count: genResult.generatedTests.length 
        });
        // Refresh the page to show the new tests
        router.refresh();
      }
    } catch (error) {
      setGenerationResult({ error: "Failed to scan and generate tests" });
    } finally {
      setIsScanning(false);
      setIsGenerating(false);
    }
  };

  const lastAnalysis = repository.last_synced_at
    ? formatDistanceToNow(new Date(repository.last_synced_at), { addSuffix: true })
    : "Never";
  const repoUrl = repository.clone_url
    ? repository.clone_url.replace(/\\.git$/, "")
    : `https://github.com/${repository.full_name}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <Link
          href="/dashboard/repositories"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Repositories
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
              <GitBranch className="h-7 w-7 text-muted-foreground" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-foreground">
                  {repository.full_name}
                </h1>
                <Badge
                  className={
                    statusBadgeStyles[repository.status] ||
                    statusBadgeStyles.active
                  }
                >
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  {repository.status.charAt(0).toUpperCase() +
                    repository.status.slice(1)}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {repository.description || "No description provided."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button 
              size="sm" 
              onClick={handleScanAndGenerate}
              disabled={isScanning || isGenerating}
            >
              {isScanning ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scanning...
                </>
              ) : isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Tests...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Auto Generate Tests
                </>
              )}
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={repoUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                View on GitHub
              </a>
            </Button>
            <Button variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Re-analyze
            </Button>
            <Link href={`/dashboard/repositories/${repository.id}/settings`}>
              <Button variant="outline" size="sm">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Generation Result Alert */}
      {generationResult && (
        <Card className={generationResult.success ? "border-primary/50 bg-primary/5" : "border-destructive/50 bg-destructive/5"}>
          <CardContent className="py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {generationResult.success ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                    <p className="text-sm font-medium text-foreground">
                      Successfully generated tests for {generationResult.count} file(s)!
                    </p>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-5 w-5 text-destructive" />
                    <p className="text-sm font-medium text-destructive">
                      {generationResult.error}
                    </p>
                  </>
                )}
              </div>
              {generationResult.success && (
                <Link href="/dashboard/tests">
                  <Button size="sm" variant="outline">
                    View Generated Tests
                  </Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {Math.round(repository.coverage_percentage || 0)}%
                </p>
                <p className="text-sm text-muted-foreground">
                  Functional Coverage
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <FlaskConical className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {repository.total_tests}
                </p>
                <p className="text-sm text-muted-foreground">Total Tests</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <FileCode className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {repository.passing_tests}
                </p>
                <p className="text-sm text-muted-foreground">Passing Tests</p>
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
                <p className="text-lg font-bold text-foreground">
                  {lastAnalysis}
                </p>
                <p className="text-sm text-muted-foreground">Last Analysis</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="tests" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tests">Recent Tests</TabsTrigger>
          <TabsTrigger value="coverage">Coverage</TabsTrigger>
          <TabsTrigger value="surfaces">Surfaces</TabsTrigger>
        </TabsList>

        <TabsContent value="tests" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Test Runs</CardTitle>
              <Link href={`/dashboard/tests/generate?repo=${repository.id}`}>
                <Button size="sm">Generate More Tests</Button>
              </Link>
            </CardHeader>
            <CardContent>
              {recentTests.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No tests generated yet.
                </p>
              )}
              <div className="space-y-3">
                {recentTests.map((test) => (
                  <div
                    key={test.id}
                    className="flex items-center gap-4 rounded-lg border border-border p-4"
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                        test.status === "passed"
                          ? "bg-primary/10 text-primary"
                          : test.status === "failed"
                            ? "bg-destructive/10 text-destructive"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {test.status === "passed" ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : test.status === "failed" ? (
                        <XCircle className="h-5 w-5" />
                      ) : (
                        <AlertCircle className="h-5 w-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {test.test_file_path}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {test.file_path}
                      </p>
                    </div>
                    <div className="text-right">
                      {test.execution_time_ms ? (
                        <Badge variant="secondary">
                          {test.execution_time_ms} ms
                        </Badge>
                      ) : (
                        <Badge variant="outline">{test.status}</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="coverage" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Coverage Trend</CardTitle>
            </CardHeader>
            <CardContent>
              {coverageHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No coverage history yet.
                </p>
              ) : (
                <div className="flex h-64 items-end gap-4">
                  {coverageHistory.map((point) => (
                    <div
                      key={point.id}
                      className="flex-1 flex flex-col items-center gap-2"
                    >
                      <div
                        className="w-full rounded-t bg-primary transition-all"
                        style={{ height: `${point.coverage_percentage * 2}px` }}
                      />
                      <span className="text-xs text-muted-foreground">
                        {new Date(point.created_at).toLocaleDateString()}
                      </span>
                      <span className="text-xs font-medium text-foreground">
                        {Math.round(point.coverage_percentage)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="surfaces" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">API Endpoints</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-foreground">-</p>
                <p className="text-sm text-muted-foreground">
                  No analysis data yet
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Components</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-foreground">-</p>
                <p className="text-sm text-muted-foreground">
                  No analysis data yet
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Functions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-foreground">-</p>
                <p className="text-sm text-muted-foreground">
                  No analysis data yet
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Detected Frameworks</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Framework detection will appear after the first analysis run.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
