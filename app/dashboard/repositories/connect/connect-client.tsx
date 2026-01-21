"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Github,
  Search,
  Loader2,
  GitBranch,
  Lock,
  Globe,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { connectRepositoriesAction } from "@/app/actions/repositories";

export interface ConnectableRepo {
  id: string;
  name: string;
  fullName: string;
  description: string;
  isPrivate: boolean;
  language: string;
  stars: number;
  updatedAt: string;
  defaultBranch: string;
  cloneUrl: string;
  connected: boolean;
}

type Step = "auth" | "select" | "configure";

const languageColors: Record<string, string> = {
  TypeScript: "bg-blue-500",
  JavaScript: "bg-yellow-500",
  Python: "bg-green-500",
  Go: "bg-cyan-500",
  Unknown: "bg-gray-500",
};

export default function ConnectRepositoryClient({
  isGitHubConnected,
  availableRepos,
}: {
  isGitHubConnected: boolean;
  availableRepos: ConnectableRepo[];
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(isGitHubConnected ? "select" : "auth");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRepos, setSelectedRepos] = useState<string[]>([]);
  const [defaultBranch, setDefaultBranch] = useState("main");
  const [autoGenerate, setAutoGenerate] = useState(true);
  const [coverageComments, setCoverageComments] = useState(true);
  const [flakyDetection, setFlakyDetection] = useState(true);

  const [state, formAction, isPending] = useActionState(
    connectRepositoriesAction,
    {}
  );

  useEffect(() => {
    if (state?.success) {
      router.push("/dashboard/repositories");
    }
  }, [router, state]);

  const filteredRepos = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return availableRepos.filter((repo) => {
      const matchesSearch =
        repo.fullName.toLowerCase().includes(query) ||
        repo.description.toLowerCase().includes(query);
      return matchesSearch;
    });
  }, [availableRepos, searchQuery]);

  const selectedRepoObjects = useMemo(() => {
    return availableRepos.filter((repo) => selectedRepos.includes(repo.id));
  }, [availableRepos, selectedRepos]);

  const repositoriesPayload = useMemo(() => {
    return selectedRepoObjects.map((repo) => ({
      id: repo.id,
      name: repo.name,
      full_name: repo.fullName,
      description: repo.description,
      language: repo.language,
      default_branch: defaultBranch || repo.defaultBranch,
      is_private: repo.isPrivate,
      clone_url: repo.cloneUrl,
    }));
  }, [selectedRepoObjects, defaultBranch]);

  const settingsPayload = useMemo(
    () => ({
      auto_generate_on_pr: autoGenerate,
      coverage_comments: coverageComments,
      flaky_detection: flakyDetection,
      default_branch_override: defaultBranch,
    }),
    [autoGenerate, coverageComments, flakyDetection, defaultBranch]
  );

  const toggleRepo = (repoId: string) => {
    setSelectedRepos((prev) =>
      prev.includes(repoId)
        ? prev.filter((id) => id !== repoId)
        : [...prev, repoId]
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/dashboard/repositories"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Repositories
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Connect Repository
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect your GitHub repositories to start generating tests
        </p>
      </div>

      <div className="flex items-center gap-4">
        {[
          { id: "auth", label: "Authenticate" },
          { id: "select", label: "Select Repos" },
          { id: "configure", label: "Configure" },
        ].map((item, index) => (
          <div key={item.id} className="flex flex-1 items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                step === item.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {index + 1}
            </div>
            <span
              className={`text-sm font-medium ${
                step === item.id ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>

      {step === "auth" && (
        <Card>
          <CardHeader>
            <CardTitle>Connect to GitHub</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm text-muted-foreground">
              Authorize TestPilot to read your repositories and create pull
              requests. We only request the minimum permissions needed.
            </p>

            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <h4 className="font-medium text-foreground">
                Permissions requested:
              </h4>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Read access to code and metadata
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Write access to pull requests
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Read access to issues (for PR linking)
                </li>
              </ul>
            </div>

            <Button className="w-full gap-2" asChild>
              <Link href="/api/github/oauth/start?mode=connect&returnTo=/dashboard/repositories/connect">
                <Github className="h-4 w-4" />
                Connect GitHub Account
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {step === "select" && (
        <Card>
          <CardHeader>
            <CardTitle>Select Repositories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search repositories..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="max-h-96 space-y-2 overflow-y-auto">
              {filteredRepos.map((repo) => {
                const updated = repo.updatedAt
                  ? formatDistanceToNow(new Date(repo.updatedAt), {
                      addSuffix: true,
                    })
                  : "recently";
                return (
                  <div
                    key={repo.id}
                    className={`flex items-center gap-4 rounded-lg border p-4 transition-colors ${
                      repo.connected
                        ? "border-border bg-muted/20"
                        : selectedRepos.includes(repo.id)
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/30"
                    }`}
                    onClick={() => {
                      if (!repo.connected) toggleRepo(repo.id);
                    }}
                  >
                    <Checkbox
                      checked={selectedRepos.includes(repo.id)}
                      onCheckedChange={() => toggleRepo(repo.id)}
                      disabled={repo.connected}
                    />
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                      <GitBranch className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          {repo.fullName}
                        </span>
                        {repo.isPrivate ? (
                          <Lock className="h-3 w-3 text-muted-foreground" />
                        ) : (
                          <Globe className="h-3 w-3 text-muted-foreground" />
                        )}
                        {repo.connected && (
                          <Badge className="bg-primary/10 text-primary">
                            Connected
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {repo.description}
                      </p>
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <div
                            className={`h-2 w-2 rounded-full ${
                              languageColors[repo.language] || "bg-gray-500"
                            }`}
                          />
                          {repo.language}
                        </span>
                        <span>Updated {updated}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredRepos.length === 0 && (
              <div className="rounded-lg border border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
                No repositories match your search.
              </div>
            )}

            <div className="flex items-center justify-between border-t border-border pt-4">
              <p className="text-sm text-muted-foreground">
                {selectedRepos.length} repositories selected
              </p>
              <Button
                onClick={() => setStep("configure")}
                disabled={selectedRepos.length === 0}
              >
                Continue
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "configure" && (
        <Card>
          <CardHeader>
            <CardTitle>Configure Test Generation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="default-branch">Default Branch</Label>
                <Input
                  id="default-branch"
                  value={defaultBranch}
                  onChange={(e) => setDefaultBranch(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  The branch to analyze and create PRs against
                </p>
              </div>

              <div className="space-y-4">
                <Label>Options</Label>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="auto-generate"
                      checked={autoGenerate}
                      onCheckedChange={(checked) =>
                        setAutoGenerate(Boolean(checked))
                      }
                    />
                    <label
                      htmlFor="auto-generate"
                      className="text-sm text-foreground"
                    >
                      Auto-generate tests on new PRs
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="coverage-comments"
                      checked={coverageComments}
                      onCheckedChange={(checked) =>
                        setCoverageComments(Boolean(checked))
                      }
                    />
                    <label
                      htmlFor="coverage-comments"
                      className="text-sm text-foreground"
                    >
                      Add coverage comments to PRs
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="flaky-detection"
                      checked={flakyDetection}
                      onCheckedChange={(checked) =>
                        setFlakyDetection(Boolean(checked))
                      }
                    />
                    <label
                      htmlFor="flaky-detection"
                      className="text-sm text-foreground"
                    >
                      Enable flaky test detection
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {state?.error && (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {state.error}
              </p>
            )}

            <form action={formAction} className="flex gap-3">
              <input
                type="hidden"
                name="repositories"
                value={JSON.stringify(repositoriesPayload)}
              />
              <input
                type="hidden"
                name="settings"
                value={JSON.stringify(settingsPayload)}
              />
              <Button variant="outline" type="button" onClick={() => setStep("select")}>
                Back
              </Button>
              <Button className="flex-1" type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Connect {selectedRepos.length} Repositories
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
