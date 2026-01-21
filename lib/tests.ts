import { query, queryOne } from "./db";

export interface GeneratedTest {
  id: string;
  repository_id: string;
  file_path: string;
  test_file_path: string;
  test_code: string;
  test_type: "unit" | "integration" | "e2e";
  status: "pending" | "running" | "passed" | "failed" | "skipped";
  error_message: string | null;
  execution_time_ms: number | null;
  ai_model: string;
  ai_prompt_tokens: number | null;
  ai_completion_tokens: number | null;
  created_at: Date;
  updated_at: Date;
}

export interface TestWithRepo extends GeneratedTest {
  repository_name: string;
  repository_full_name: string;
}

export interface TestDetail extends GeneratedTest {
  repository_name: string;
  repository_full_name: string;
  repository_default_branch: string;
}

export interface TestRunWithRepo extends TestRun {
  repository_name: string;
  repository_full_name: string;
}

export interface TestRun {
  id: string;
  repository_id: string;
  triggered_by: "manual" | "pr" | "push" | "schedule";
  pr_number: number | null;
  commit_sha: string | null;
  branch: string | null;
  status: "pending" | "running" | "completed" | "failed";
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  duration_ms: number | null;
  started_at: Date | null;
  completed_at: Date | null;
  created_at: Date;
}

// Get all tests for a repository
export async function getRepositoryTests(
  repoId: string
): Promise<GeneratedTest[]> {
  const tests = await query<GeneratedTest>(
    `SELECT * FROM generated_tests WHERE repository_id = $1 ORDER BY created_at DESC`,
    [repoId]
  );
  return tests;
}

// Get recent tests for a user across all repos
export async function getUserRecentTests(
  userId: string,
  limit: number = 10
): Promise<TestWithRepo[]> {
  const tests = await query<TestWithRepo>(
    `SELECT gt.*, r.name as repository_name, r.full_name as repository_full_name
     FROM generated_tests gt
     JOIN repositories r ON gt.repository_id = r.id
     WHERE r.user_id = $1
     ORDER BY gt.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return tests;
}

export async function getUserPendingTests(
  userId: string,
  limit: number = 10
): Promise<TestWithRepo[]> {
  return query<TestWithRepo>(
    `SELECT gt.*, r.name as repository_name, r.full_name as repository_full_name
     FROM generated_tests gt
     JOIN repositories r ON gt.repository_id = r.id
     WHERE r.user_id = $1 AND gt.status = 'pending'
     ORDER BY gt.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
}

export async function getUserRecentTestRuns(
  userId: string,
  limit: number = 10
): Promise<TestRunWithRepo[]> {
  return query<TestRunWithRepo>(
    `SELECT tr.*, r.name as repository_name, r.full_name as repository_full_name
     FROM test_runs tr
     JOIN repositories r ON tr.repository_id = r.id
     WHERE r.user_id = $1
     ORDER BY tr.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
}

// Get test by ID
export async function getTest(testId: string): Promise<GeneratedTest | null> {
  return queryOne<GeneratedTest>(
    `SELECT * FROM generated_tests WHERE id = $1`,
    [testId]
  );
}

export async function getTestWithRepo(
  testId: string
): Promise<TestDetail | null> {
  return queryOne<TestDetail>(
    `SELECT gt.*, r.name as repository_name, r.full_name as repository_full_name, r.default_branch as repository_default_branch
     FROM generated_tests gt
     JOIN repositories r ON gt.repository_id = r.id
     WHERE gt.id = $1`,
    [testId]
  );
}

// Create a new test
export async function createTest(data: {
  repository_id: string;
  file_path: string;
  test_file_path: string;
  test_code: string;
  test_type: GeneratedTest["test_type"];
  ai_model: string;
  ai_prompt_tokens?: number;
  ai_completion_tokens?: number;
}): Promise<GeneratedTest> {
  const test = await queryOne<GeneratedTest>(
    `INSERT INTO generated_tests 
     (repository_id, file_path, test_file_path, test_code, test_type, status, ai_model, ai_prompt_tokens, ai_completion_tokens)
     VALUES ($1, $2, $3, $4, $5, 'passed', $6, $7, $8)
     RETURNING *`,
    [
      data.repository_id,
      data.file_path,
      data.test_file_path,
      data.test_code,
      data.test_type,
      data.ai_model,
      data.ai_prompt_tokens || null,
      data.ai_completion_tokens || null,
    ]
  );

  if (!test) throw new Error("Failed to create test");
  return test;
}

// Update test status
export async function updateTestStatus(
  testId: string,
  status: GeneratedTest["status"],
  errorMessage?: string,
  executionTimeMs?: number
): Promise<void> {
  await query(
    `UPDATE generated_tests 
     SET status = $1, error_message = $2, execution_time_ms = $3, updated_at = NOW()
     WHERE id = $4`,
    [status, errorMessage || null, executionTimeMs || null, testId]
  );
}

// Get test runs for a repository
export async function getRepositoryTestRuns(
  repoId: string,
  limit: number = 20
): Promise<TestRun[]> {
  return query<TestRun>(
    `SELECT * FROM test_runs WHERE repository_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [repoId, limit]
  );
}

// Create a test run
export async function createTestRun(data: {
  repository_id: string;
  triggered_by: TestRun["triggered_by"];
  pr_number?: number;
  commit_sha?: string;
  branch?: string;
}): Promise<TestRun> {
  const run = await queryOne<TestRun>(
    `INSERT INTO test_runs (repository_id, triggered_by, pr_number, commit_sha, branch, status, total_tests, passed_tests, failed_tests, skipped_tests)
     VALUES ($1, $2, $3, $4, $5, 'pending', 0, 0, 0, 0)
     RETURNING *`,
    [
      data.repository_id,
      data.triggered_by,
      data.pr_number || null,
      data.commit_sha || null,
      data.branch || null,
    ]
  );

  if (!run) throw new Error("Failed to create test run");
  return run;
}

// Update test run
export async function updateTestRun(
  runId: string,
  data: Partial<
    Pick<
      TestRun,
      | "status"
      | "total_tests"
      | "passed_tests"
      | "failed_tests"
      | "skipped_tests"
      | "duration_ms"
    >
  >
): Promise<void> {
  const updates: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      updates.push(`${key} = $${paramIndex++}`);
      values.push(value);
    }
  }

  if (data.status === "running") {
    updates.push(`started_at = NOW()`);
  } else if (data.status === "completed" || data.status === "failed") {
    updates.push(`completed_at = NOW()`);
  }

  values.push(runId);

  await query(
    `UPDATE test_runs SET ${updates.join(", ")} WHERE id = $${paramIndex}`,
    values
  );
}

// Get test statistics for a user
export async function getUserTestStats(userId: string): Promise<{
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  total_coverage: number;
  tests_this_month: number;
}> {
  const stats = await queryOne<{
    total_tests: number;
    passed_tests: number;
    failed_tests: number;
    tests_this_month: number;
  }>(
    `SELECT 
      COUNT(*)::int as total_tests,
      COUNT(*) FILTER (WHERE gt.status = 'passed')::int as passed_tests,
      COUNT(*) FILTER (WHERE gt.status = 'failed')::int as failed_tests,
      COUNT(*) FILTER (WHERE gt.created_at > NOW() - INTERVAL '30 days')::int as tests_this_month
     FROM generated_tests gt
     JOIN repositories r ON gt.repository_id = r.id
     WHERE r.user_id = $1`,
    [userId]
  );

  const coverage = await queryOne<{ avg_coverage: number }>(
    `SELECT COALESCE(AVG(cr.coverage_percentage), 0)::float as avg_coverage
     FROM coverage_reports cr
     JOIN repositories r ON cr.repository_id = r.id
     WHERE r.user_id = $1
       AND cr.created_at = (
         SELECT MAX(created_at) FROM coverage_reports 
         WHERE repository_id = cr.repository_id
       )`,
    [userId]
  );

  return {
    total_tests: stats?.total_tests || 0,
    passed_tests: stats?.passed_tests || 0,
    failed_tests: stats?.failed_tests || 0,
    total_coverage: coverage?.avg_coverage || 0,
    tests_this_month: stats?.tests_this_month || 0,
  };
}
