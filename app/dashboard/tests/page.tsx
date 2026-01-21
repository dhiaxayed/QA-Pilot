import { getCurrentUser } from "@/lib/auth";
import { getUserPendingTests, getUserRecentTestRuns, getUserTestStats, getUserRecentTests } from "@/lib/tests";
import { redirect } from "next/navigation";
import TestsClient from "./tests-client";

export default async function TestsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [stats, recentRuns, pendingTests, allTests] = await Promise.all([
    getUserTestStats(user.id),
    getUserRecentTestRuns(user.id, 10),
    getUserPendingTests(user.id, 10),
    getUserRecentTests(user.id, 50), // Get more tests
  ]);

  const serializedRuns = recentRuns.map((run) => ({
    ...run,
    created_at: run.created_at.toISOString(),
    started_at: run.started_at ? run.started_at.toISOString() : null,
    completed_at: run.completed_at ? run.completed_at.toISOString() : null,
  }));

  const serializedPending = pendingTests.map((test) => ({
    ...test,
    created_at: test.created_at.toISOString(),
    updated_at: test.updated_at.toISOString(),
  }));

  const serializedTests = allTests.map((test) => ({
    ...test,
    created_at: test.created_at.toISOString(),
    updated_at: test.updated_at.toISOString(),
  }));

  return (
    <TestsClient
      stats={stats}
      recentRuns={serializedRuns}
      pendingTests={serializedPending}
      allTests={serializedTests}
    />
  );
}
