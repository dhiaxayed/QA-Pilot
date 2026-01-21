import { getCurrentUser } from "@/lib/auth";
import { getUserRepositories } from "@/lib/repositories";
import { getUserDailyStats, getFlakyTests } from "@/lib/analytics";
import { getUserRecentTestRuns, getUserTestStats } from "@/lib/tests";
import { redirect } from "next/navigation";
import AnalyticsClient from "./analytics-client";

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [repositories, dailyStats, flakyTests, recentRuns, testStats] =
    await Promise.all([
      getUserRepositories(user.id),
      getUserDailyStats(user.id, 30),
      getFlakyTests(user.id, 5),
      getUserRecentTestRuns(user.id, 5),
      getUserTestStats(user.id),
    ]);

  return (
    <AnalyticsClient
      repositories={repositories.map((repo) => ({
        ...repo,
        created_at: repo.created_at.toISOString(),
        updated_at: repo.updated_at.toISOString(),
        last_synced_at: repo.last_synced_at
          ? repo.last_synced_at.toISOString()
          : null,
      }))}
      dailyStats={dailyStats}
      flakyTests={flakyTests}
      recentRuns={recentRuns.map((run) => ({
        ...run,
        created_at: run.created_at.toISOString(),
        started_at: run.started_at ? run.started_at.toISOString() : null,
        completed_at: run.completed_at ? run.completed_at.toISOString() : null,
      }))}
      testStats={testStats}
    />
  );
}
