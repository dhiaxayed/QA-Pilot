"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  GitBranch,
  Sparkles,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import type { RepositoryWithStats } from "@/lib/repositories";
import {
  generateTestsAction,
  analyzeCodeAction,
  suggestTestCasesAction,
} from "@/app/actions/tests";

type RepositoryClient = Omit<
  RepositoryWithStats,
  "created_at" | "updated_at" | "last_synced_at"
> & {
  created_at: string;
  updated_at: string;
  last_synced_at: string | null;
};

export default function GenerateTestsClient({
  repositories,
  initialRepoId,
}: {
  repositories: RepositoryClient[];
  initialRepoId: string;
}) {
  const [repositoryId, setRepositoryId] = useState(initialRepoId);
  const [language, setLanguage] = useState("");
  const [testType, setTestType] = useState("unit");
  const [sourceCode, setSourceCode] = useState("");
  const [analysis, setAnalysis] = useState<{
    complexity: "low" | "medium" | "high";
    suggestions: string[];
    estimatedTests: number;
  } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [suggestedCases, setSuggestedCases] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const selectedRepo = useMemo(
    () => repositories.find((repo) => repo.id === repositoryId),
    [repositories, repositoryId]
  );

  useEffect(() => {
    if (selectedRepo?.language && !language) {
      setLanguage(selectedRepo.language.toLowerCase());
    }
  }, [selectedRepo, language]);

  const [state, formAction, isPending] = useActionState(
    generateTestsAction,
    {}
  );

  const complexityTone: Record<string, string> = {
    low: "bg-emerald-500/10 text-emerald-600",
    medium: "bg-yellow-500/10 text-yellow-600",
    high: "bg-red-500/10 text-red-600",
  };

  const handleAnalyze = async () => {
    if (!sourceCode || !language) {
      setAnalysisError("Add source code and select a language before analyzing.");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await analyzeCodeAction(sourceCode, language);
      if (result.error) {
        setAnalysisError(result.error);
        setAnalysis(null);
      } else if (result.analysis) {
        setAnalysis(result.analysis);
      }
    } catch (error) {
      console.error("Failed to analyze code:", error);
      setAnalysisError("Failed to analyze the code. Try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSuggestCases = async () => {
    if (!sourceCode || !language) {
      setAnalysisError("Add source code and select a language before suggesting cases.");
      return;
    }

    setIsSuggesting(true);
    setAnalysisError(null);
    try {
      const result = await suggestTestCasesAction(sourceCode, language);
      if (result.error) {
        setAnalysisError(result.error);
        setSuggestedCases([]);
      } else if (result.suggestedCases) {
        setSuggestedCases(result.suggestedCases);
      }
    } catch (error) {
      console.error("Failed to suggest test cases:", error);
      setAnalysisError("Failed to suggest test cases. Try again.");
    } finally {
      setIsSuggesting(false);
    }
  };

  if (repositories.length === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/dashboard/tests"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Test Generation
        </Link>
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm text-muted-foreground">
              Connect a repository before generating tests.
            </p>
            <Link href="/dashboard/repositories/connect" className="mt-4 inline-flex">
              <Button>Connect Repository</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/dashboard/tests"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Test Generation
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-foreground">Generate Tests</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Provide code samples and let our AI generate coverage-ready tests.
        </p>
      </div>

      <form action={formAction} className="space-y-6">
        <input type="hidden" name="repositoryId" value={repositoryId} />
        <input type="hidden" name="language" value={language} />
        <input type="hidden" name="testType" value={testType} />

        <Card>
          <CardHeader>
            <CardTitle>Repository</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Repository</Label>
              <Select value={repositoryId} onValueChange={setRepositoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a repository" />
                </SelectTrigger>
                <SelectContent>
                  {repositories.map((repo) => (
                    <SelectItem key={repo.id} value={repo.id}>
                      <div className="flex items-center gap-2">
                        <GitBranch className="h-4 w-4" />
                        {repo.full_name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="file-path">File Path</Label>
                <Input
                  id="file-path"
                  name="filePath"
                  placeholder="src/components/user-card.tsx"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                <SelectContent>
                  {[
                    { label: "TypeScript", value: "typescript" },
                    { label: "JavaScript", value: "javascript" },
                    { label: "Python", value: "python" },
                    { label: "Go", value: "go" },
                    { label: "Rust", value: "rust" },
                    { label: "Java", value: "java" },
                    { label: "C#", value: "csharp" },
                  ].map((lang) => (
                    <SelectItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Test Preferences</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Test Type</Label>
              <Select value={testType} onValueChange={setTestType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select test type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unit">Unit</SelectItem>
                  <SelectItem value="integration">Integration</SelectItem>
                  <SelectItem value="e2e">E2E</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="framework">Preferred Framework (optional)</Label>
              <Input id="framework" name="framework" placeholder="Vitest" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Source Code</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="source-code">Paste your code</Label>
            <Textarea
              id="source-code"
              name="sourceCode"
              placeholder="Paste the source code you want to generate tests for..."
              className="min-h-[280px]"
              value={sourceCode}
              onChange={(event) => setSourceCode(event.target.value)}
              required
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>QA Insights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleAnalyze}
                disabled={isAnalyzing || !sourceCode || !language}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  "Analyze Testability"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleSuggestCases}
                disabled={isSuggesting || !sourceCode || !language}
              >
                {isSuggesting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Suggesting...
                  </>
                ) : (
                  "Suggest Test Cases"
                )}
              </Button>
            </div>

            {analysisError && (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {analysisError}
              </p>
            )}

            {analysis && (
              <div className="space-y-3 rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={complexityTone[analysis.complexity]}>
                    {analysis.complexity} complexity
                  </Badge>
                  <Badge variant="outline">
                    {analysis.estimatedTests} tests recommended
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    Testability suggestions
                  </p>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {analysis.suggestions.map((suggestion, idx) => (
                      <li key={idx}>- {suggestion}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {suggestedCases.length > 0 && (
              <div className="space-y-2 rounded-lg border border-border p-4">
                <p className="text-sm font-medium text-foreground">
                  Suggested test cases
                </p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {suggestedCases.map((testCase, idx) => (
                    <li key={idx}>- {testCase}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {state?.error && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {state.error}
          </p>
        )}

        <Button
          className="w-full gap-2"
          size="lg"
          type="submit"
          disabled={!repositoryId || !language || isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating tests...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate Tests
            </>
          )}
        </Button>
      </form>

      {state?.testCode && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Generated Tests</CardTitle>
              <p className="text-sm text-muted-foreground">
                Review and save your AI-generated test suite.
              </p>
            </div>
            {state?.testId && (
              <Link href={`/dashboard/tests/${state.testId}`}>
                <Button variant="outline" size="sm">
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  View Details
                </Button>
              </Link>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <Badge className="bg-primary/10 text-primary">
              Generated successfully
            </Badge>
            <pre className="max-h-[420px] overflow-auto rounded-lg bg-background p-4 text-sm">
              <code className="text-foreground">{state.testCode}</code>
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
