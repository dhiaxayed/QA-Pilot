import { query, queryOne } from "./db";

export interface Repository {
  id: string;
  user_id: string;
  github_repo_id: string | null;
  name: string;
  full_name: string;
  description: string | null;
  language: string | null;
  default_branch: string;
  is_private: boolean;
  clone_url: string | null;
  status: "active" | "syncing" | "error" | "disconnected";
  last_synced_at: Date | null;
  settings: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface RepositoryWithStats extends Repository {
  coverage_percentage: number | null;
  total_tests: number;
  passing_tests: number;
  failing_tests: number;
}

// Get all repositories for a user
export async function getUserRepositories(
  userId: string
): Promise<RepositoryWithStats[]> {
  const repos = await query<RepositoryWithStats>(
    `SELECT 
      r.*,
      COALESCE(
        (SELECT coverage_percentage FROM coverage_reports 
         WHERE repository_id = r.id 
         ORDER BY created_at DESC LIMIT 1), 0
      ) as coverage_percentage,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id)::int as total_tests,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id AND status = 'passed')::int as passing_tests,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id AND status = 'failed')::int as failing_tests
     FROM repositories r
     WHERE r.user_id = $1
     ORDER BY r.updated_at DESC`,
    [userId]
  );
  return repos;
}

// Get repository by ID
export async function getRepository(
  repoId: string,
  userId: string
): Promise<RepositoryWithStats | null> {
  const repo = await queryOne<RepositoryWithStats>(
    `SELECT 
      r.*,
      COALESCE(
        (SELECT coverage_percentage FROM coverage_reports 
         WHERE repository_id = r.id 
         ORDER BY created_at DESC LIMIT 1), 0
      ) as coverage_percentage,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id)::int as total_tests,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id AND status = 'passed')::int as passing_tests,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id AND status = 'failed')::int as failing_tests
     FROM repositories r
     WHERE r.id = $1 AND r.user_id = $2`,
    [repoId, userId]
  );
  return repo;
}

// Create a new repository
export async function createRepository(
  userId: string,
  data: {
    name: string;
    full_name: string;
    description?: string;
    language?: string;
    default_branch?: string;
    is_private?: boolean;
    clone_url?: string;
    github_repo_id?: string;
  }
): Promise<Repository> {
  const repo = await queryOne<Repository>(
    `INSERT INTO repositories (user_id, github_repo_id, name, full_name, description, language, default_branch, is_private, clone_url, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active')
     RETURNING *`,
    [
      userId,
      data.github_repo_id || null,
      data.name,
      data.full_name,
      data.description || null,
      data.language || null,
      data.default_branch || "main",
      data.is_private ?? false,
      data.clone_url || null,
    ]
  );

  if (!repo) {
    throw new Error("Failed to create repository");
  }

  return repo;
}

// Update repository settings
export async function updateRepositorySettings(
  repoId: string,
  userId: string,
  settings: Record<string, unknown>
): Promise<Repository | null> {
  const repo = await queryOne<Repository>(
    `UPDATE repositories 
     SET settings = settings || $1::jsonb, updated_at = NOW()
     WHERE id = $2 AND user_id = $3
     RETURNING *`,
    [JSON.stringify(settings), repoId, userId]
  );
  return repo;
}

// Delete repository
export async function deleteRepository(
  repoId: string,
  userId: string
): Promise<boolean> {
  const result = await query(
    `DELETE FROM repositories WHERE id = $1 AND user_id = $2`,
    [repoId, userId]
  );
  return result.length >= 0;
}

// Update repository sync status
export async function updateRepositoryStatus(
  repoId: string,
  status: Repository["status"]
): Promise<void> {
  await query(
    `UPDATE repositories SET status = $1, last_synced_at = NOW(), updated_at = NOW() WHERE id = $2`,
    [status, repoId]
  );
}

// Get repository by ID (without user check - for internal use)
export async function getRepositoryById(
  repoId: string
): Promise<RepositoryWithStats | null> {
  const repo = await queryOne<RepositoryWithStats>(
    `SELECT 
      r.*,
      COALESCE(
        (SELECT coverage_percentage FROM coverage_reports 
         WHERE repository_id = r.id 
         ORDER BY created_at DESC LIMIT 1), 0
      ) as coverage_percentage,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id)::int as total_tests,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id AND status = 'passed')::int as passing_tests,
      (SELECT COUNT(*) FROM generated_tests WHERE repository_id = r.id AND status = 'failed')::int as failing_tests
     FROM repositories r
     WHERE r.id = $1`,
    [repoId]
  );
  return repo;
}
