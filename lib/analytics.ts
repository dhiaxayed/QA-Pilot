import { query, queryOne } from "./db";

export interface CoverageReport {
  id: string;
  repository_id: string;
  commit_sha: string | null;
  branch: string;
  coverage_percentage: number;
  lines_covered: number;
  lines_total: number;
  branches_covered: number;
  branches_total: number;
  functions_covered: number;
  functions_total: number;
  uncovered_files: string[];
  created_at: Date;
}

export interface DailyStats {
  date: string;
  tests_generated: number;
  tests_passed: number;
  tests_failed: number;
  coverage_avg: number;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  repository_id: string | null;
  action: string;
  description: string;
  metadata: Record<string, unknown>;
  created_at: Date;
  repository_name?: string;
}

// Get coverage history for a repository
export async function getRepositoryCoverageHistory(
  repoId: string,
  days: number = 30
): Promise<CoverageReport[]> {
  return query<CoverageReport>(
    `SELECT * FROM coverage_reports 
     WHERE repository_id = $1 AND created_at > NOW() - INTERVAL '1 day' * $2
     ORDER BY created_at ASC`,
    [repoId, days]
  );
}

// Get latest coverage for a repository
export async function getLatestCoverage(
  repoId: string
): Promise<CoverageReport | null> {
  return queryOne<CoverageReport>(
    `SELECT * FROM coverage_reports 
     WHERE repository_id = $1
     ORDER BY created_at DESC LIMIT 1`,
    [repoId]
  );
}

// Create a coverage report
export async function createCoverageReport(data: {
  repository_id: string;
  commit_sha?: string;
  branch: string;
  coverage_percentage: number;
  lines_covered: number;
  lines_total: number;
  branches_covered?: number;
  branches_total?: number;
  functions_covered?: number;
  functions_total?: number;
  uncovered_files?: string[];
}): Promise<CoverageReport> {
  const report = await queryOne<CoverageReport>(
    `INSERT INTO coverage_reports 
     (repository_id, commit_sha, branch, coverage_percentage, lines_covered, lines_total, 
      branches_covered, branches_total, functions_covered, functions_total, uncovered_files)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      data.repository_id,
      data.commit_sha || null,
      data.branch,
      data.coverage_percentage,
      data.lines_covered,
      data.lines_total,
      data.branches_covered || 0,
      data.branches_total || 0,
      data.functions_covered || 0,
      data.functions_total || 0,
      JSON.stringify(data.uncovered_files || []),
    ]
  );

  if (!report) throw new Error("Failed to create coverage report");
  return report;
}

// Get daily stats for a user
export async function getUserDailyStats(
  userId: string,
  days: number = 30
): Promise<DailyStats[]> {
  const stats = await query<DailyStats>(
    `WITH date_series AS (
      SELECT generate_series(
        CURRENT_DATE - INTERVAL '1 day' * ($2 - 1),
        CURRENT_DATE,
        '1 day'
      )::date as date
    ),
    daily_tests AS (
      SELECT 
        DATE(gt.created_at) as date,
        COUNT(*)::int as tests_generated,
        COUNT(*) FILTER (WHERE gt.status = 'passed')::int as tests_passed,
        COUNT(*) FILTER (WHERE gt.status = 'failed')::int as tests_failed
      FROM generated_tests gt
      JOIN repositories r ON gt.repository_id = r.id
      WHERE r.user_id = $1 AND gt.created_at > NOW() - INTERVAL '1 day' * $2
      GROUP BY DATE(gt.created_at)
    ),
    daily_coverage AS (
      SELECT 
        DATE(cr.created_at) as date,
        AVG(cr.coverage_percentage)::float as coverage_avg
      FROM coverage_reports cr
      JOIN repositories r ON cr.repository_id = r.id
      WHERE r.user_id = $1 AND cr.created_at > NOW() - INTERVAL '1 day' * $2
      GROUP BY DATE(cr.created_at)
    )
    SELECT 
      ds.date::text,
      COALESCE(dt.tests_generated, 0) as tests_generated,
      COALESCE(dt.tests_passed, 0) as tests_passed,
      COALESCE(dt.tests_failed, 0) as tests_failed,
      COALESCE(dc.coverage_avg, 0) as coverage_avg
    FROM date_series ds
    LEFT JOIN daily_tests dt ON ds.date = dt.date
    LEFT JOIN daily_coverage dc ON ds.date = dc.date
    ORDER BY ds.date ASC`,
    [userId, days]
  );

  return stats;
}

// Log activity
export async function logActivity(data: {
  user_id: string;
  repository_id?: string;
  action: string;
  description: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await query(
    `INSERT INTO activity_logs (user_id, repository_id, action, description, metadata)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      data.user_id,
      data.repository_id || null,
      data.action,
      data.description,
      JSON.stringify(data.metadata || {}),
    ]
  );
}

// Get recent activity for a user
export async function getUserActivity(
  userId: string,
  limit: number = 20
): Promise<ActivityLog[]> {
  return query<ActivityLog>(
    `SELECT al.*, r.name as repository_name
     FROM activity_logs al
     LEFT JOIN repositories r ON al.repository_id = r.id
     WHERE al.user_id = $1
     ORDER BY al.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
}

// Get flaky tests for a user
export async function getFlakyTests(
  userId: string,
  limit: number = 10
): Promise<
  {
    test_id: string;
    file_path: string;
    test_file_path: string;
    repository_name: string;
    flaky_rate: number;
    total_runs: number;
  }[]
> {
  return query(
    `WITH test_runs_summary AS (
      SELECT 
        gt.id as test_id,
        gt.file_path,
        gt.test_file_path,
        r.name as repository_name,
        COUNT(*)::int as total_runs,
        COUNT(*) FILTER (WHERE gt.status = 'passed')::int as passed,
        COUNT(*) FILTER (WHERE gt.status = 'failed')::int as failed
      FROM generated_tests gt
      JOIN repositories r ON gt.repository_id = r.id
      WHERE r.user_id = $1
      GROUP BY gt.id, gt.file_path, gt.test_file_path, r.name
      HAVING COUNT(*) > 1
    )
    SELECT 
      test_id,
      file_path,
      test_file_path,
      repository_name,
      (CASE WHEN total_runs > 0 
        THEN (1.0 - ABS(passed::float - failed::float) / total_runs::float) 
        ELSE 0 
      END)::float as flaky_rate,
      total_runs
    FROM test_runs_summary
    WHERE passed > 0 AND failed > 0
    ORDER BY flaky_rate DESC
    LIMIT $2`,
    [userId, limit]
  );
}
