"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  GitBranch,
  Search,
  Plus,
  MoreVertical,
  ExternalLink,
  Settings,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import type { RepositoryWithStats } from "@/lib/repositories";
import { disconnectRepositoryAction, syncRepositoryAction } from "@/app/actions/repositories";

const languageColors: Record<string, string> = {
  TypeScript: "bg-blue-500",
  JavaScript: "bg-yellow-500",
  Python: "bg-green-500",
  MDX: "bg-orange-500",
};

const statusLabels: Record<string, { label: string; className: string; icon: JSX.Element }> = {
  active: {
    label: "Active",
    className: "bg-primary/10 text-primary hover:bg-primary/20",
    icon: <CheckCircle2 className="mr-1 h-3 w-3" />,
  },
  syncing: {
    label: "Syncing",
    className: "bg-muted text-muted-foreground",
    icon: <Clock className="mr-1 h-3 w-3" />,
  },
  error: {
    label: "Issues",
    className: "bg-warning/10 text-warning hover:bg-warning/20",
    icon: <AlertCircle className="mr-1 h-3 w-3" />,
  },
  disconnected: {
    label: "Disconnected",
    className: "bg-secondary text-muted-foreground",
    icon: <AlertCircle className="mr-1 h-3 w-3" />,
  },
};

type RepositoryClient = Omit<
  RepositoryWithStats,
  "created_at" | "updated_at" | "last_synced_at"
> & {
  created_at: string;
  updated_at: string;
  last_synced_at: string | null;
};

export default function RepositoriesClient({
  repositories,
}: {
  repositories: RepositoryClient[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");

  const filteredRepos = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return repositories.filter((repo) => {
      const matchesSearch =
        repo.full_name.toLowerCase().includes(query) ||
        (repo.description || "").toLowerCase().includes(query);
      const matchesFilter =
        filter === "all" || repo.status === filter;
      return matchesSearch && matchesFilter;
    });
  }, [repositories, searchQuery, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Repositories</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your connected repositories and test coverage
          </p>
        </div>
        <Link href="/dashboard/repositories/connect">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Connect Repository
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search repositories..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              {["all", "active", "syncing", "error", "disconnected"].map((status) => (
                <Button
                  key={status}
                  variant={filter === status ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter(status)}
                >
                  {status === "all" ? "All" : status[0].toUpperCase() + status.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4">
        {filteredRepos.map((repo) => {
          const status = statusLabels[repo.status] || statusLabels.active;
          const lastAnalysis = repo.last_synced_at
            ? formatDistanceToNow(new Date(repo.last_synced_at), { addSuffix: true })
            : "Never";
          return (
            <Card key={repo.id} className="transition-colors hover:bg-muted/30">
              <CardContent className="pt-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                      <GitBranch className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/dashboard/repositories/${repo.id}`}
                          className="text-lg font-semibold text-foreground hover:underline"
                        >
                          {repo.full_name}
                        </Link>
                        <div className="flex items-center gap-1">
                          <div
                            className={`h-2 w-2 rounded-full ${
                              languageColors[repo.language || "Unknown"] || "bg-gray-500"
                            }`}
                          />
                          <span className="text-xs text-muted-foreground">
                            {repo.language || "Unknown"}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {repo.description || "No description provided."}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <GitBranch className="h-3 w-3" />
                          {repo.default_branch}
                        </span>
                        <span>Last analysis: {lastAnalysis}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">
                          {Math.round(repo.coverage_percentage || 0)}%
                        </p>
                        <p className="text-xs text-muted-foreground">Coverage</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">
                          {repo.total_tests}
                        </p>
                        <p className="text-xs text-muted-foreground">Tests</p>
                      </div>
                      <div>
                        <Badge className={status.className}>
                          {status.icon}
                          {status.label}
                        </Badge>
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                          <span className="sr-only">More options</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/repositories/${repo.id}`}>
                            <ExternalLink className="mr-2 h-4 w-4" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <form action={syncRepositoryAction.bind(null, repo.id)}>
                            <button type="submit" className="flex w-full items-center">
                              <RefreshCw className="mr-2 h-4 w-4" />
                              Re-analyze
                            </button>
                          </form>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/repositories/${repo.id}/settings`}>
                            <Settings className="mr-2 h-4 w-4" />
                            Settings
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" asChild>
                          <form action={disconnectRepositoryAction.bind(null, repo.id)}>
                            <button type="submit" className="flex w-full items-center text-destructive">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Disconnect
                            </button>
                          </form>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredRepos.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <GitBranch className="h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">
              No repositories found
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {searchQuery
                ? "Try a different search term"
                : "Connect your first repository to get started"}
            </p>
            {!searchQuery && (
              <Link href="/dashboard/repositories/connect" className="mt-4">
                <Button>Connect Repository</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
