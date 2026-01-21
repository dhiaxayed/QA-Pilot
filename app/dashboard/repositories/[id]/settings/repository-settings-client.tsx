"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import type { RepositoryWithStats } from "@/lib/repositories";
import { updateRepositorySettingsAction } from "@/app/actions/repositories";

type RepositoryClient = Omit<
  RepositoryWithStats,
  "created_at" | "updated_at" | "last_synced_at"
> & {
  created_at: string;
  updated_at: string;
  last_synced_at: string | null;
};

export default function RepositorySettingsClient({
  repository,
}: {
  repository: RepositoryClient;
}) {
  const settings = (repository.settings || {}) as Record<string, unknown>;
  const [defaultBranch, setDefaultBranch] = useState(
    (settings.default_branch_override as string) || repository.default_branch
  );
  const [autoGenerate, setAutoGenerate] = useState(
    Boolean(settings.auto_generate_on_pr ?? true)
  );
  const [coverageComments, setCoverageComments] = useState(
    Boolean(settings.coverage_comments ?? true)
  );
  const [flakyDetection, setFlakyDetection] = useState(
    Boolean(settings.flaky_detection ?? true)
  );
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSave = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await updateRepositorySettingsAction(repository.id, {
        default_branch_override: defaultBranch,
        auto_generate_on_pr: autoGenerate,
        coverage_comments: coverageComments,
        flaky_detection: flakyDetection,
      });

      if (result?.error) {
        setMessage(result.error);
      } else {
        setMessage("Repository settings updated.");
      }
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={`/dashboard/repositories/${repository.id}`}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Repository
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Repository Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure how TestPilot analyzes {repository.full_name}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Defaults</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="default-branch">Default Branch</Label>
            <Input
              id="default-branch"
              value={defaultBranch}
              onChange={(event) => setDefaultBranch(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Branch used for analysis and pull requests
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Checkbox
                id="auto-generate"
                checked={autoGenerate}
                onCheckedChange={(checked) => setAutoGenerate(Boolean(checked))}
              />
              <label htmlFor="auto-generate" className="text-sm text-foreground">
                Auto-generate tests on new pull requests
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

          {message && (
            <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              {message}
            </p>
          )}

          <Button className="gap-2" onClick={handleSave} disabled={isPending}>
            <Save className="h-4 w-4" />
            Save Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
