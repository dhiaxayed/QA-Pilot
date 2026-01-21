import { getCurrentUser } from "@/lib/auth";
import { getRepository } from "@/lib/repositories";
import { getRepositoryTests } from "@/lib/tests";
import { getRepositoryCoverageHistory } from "@/lib/analytics";
import { notFound, redirect } from "next/navigation";
import RepositoryDetailClient from "./repository-detail-client";

export default async function RepositoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const repo = await getRepository(id, user.id);
  if (!repo) {
    notFound();
  }

  const [tests, coverageHistory] = await Promise.all([
    getRepositoryTests(repo.id),
    getRepositoryCoverageHistory(repo.id, 6),
  ]);

  const repository = {
    ...repo,
    created_at: repo.created_at.toISOString(),
    updated_at: repo.updated_at.toISOString(),
    last_synced_at: repo.last_synced_at ? repo.last_synced_at.toISOString() : null,
  };

  const serializedTests = tests.map((test) => ({
    ...test,
    created_at: test.created_at.toISOString(),
    updated_at: test.updated_at.toISOString(),
  }));

  const serializedCoverage = coverageHistory.map((report) => ({
    ...report,
    created_at: report.created_at.toISOString(),
  }));

  return (
    <RepositoryDetailClient
      repository={repository}
      recentTests={serializedTests.slice(0, 5)}
      coverageHistory={serializedCoverage}
    />
  );
}
