const GITHUB_API_BASE = "https://api.github.com";

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}.`);
  }
  return value;
}

export function getGitHubRedirectUri(): string {
  const appUrl = getRequiredEnv("NEXT_PUBLIC_APP_URL").replace(/\/$/, "");
  return `${appUrl}/api/github/oauth/callback`;
}

export function getGitHubAuthUrl(state: string, scopes: string[]): string {
  const clientId = getRequiredEnv("GITHUB_CLIENT_ID");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getGitHubRedirectUri(),
    scope: scopes.join(" "),
    state,
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export async function exchangeCodeForToken(code: string): Promise<string> {
  const clientId = getRequiredEnv("GITHUB_CLIENT_ID");
  const clientSecret = getRequiredEnv("GITHUB_CLIENT_SECRET");

  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: getGitHubRedirectUri(),
    }),
  });

  const data = (await response.json()) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };

  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || "GitHub OAuth failed.");
  }

  return data.access_token;
}

export interface GitHubUser {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string | null;
  html_url: string;
}

export async function fetchGitHubUser(token: string): Promise<GitHubUser> {
  const response = await fetch(`${GITHUB_API_BASE}/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch GitHub user.");
  }

  return (await response.json()) as GitHubUser;
}

export async function fetchGitHubPrimaryEmail(
  token: string
): Promise<string | null> {
  const response = await fetch(`${GITHUB_API_BASE}/user/emails`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
  });

  if (!response.ok) {
    return null;
  }

  const emails = (await response.json()) as Array<{
    email: string;
    primary: boolean;
    verified: boolean;
  }>;

  const primary = emails.find((entry) => entry.primary && entry.verified);
  return primary?.email || emails.find((entry) => entry.verified)?.email || null;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  description: string | null;
  language: string | null;
  default_branch: string;
  clone_url: string;
  html_url: string;
  stargazers_count: number;
  updated_at: string;
  owner: {
    login: string;
  };
}

export async function fetchGitHubRepos(token: string): Promise<GitHubRepo[]> {
  const response = await fetch(
    `${GITHUB_API_BASE}/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch GitHub repositories.");
  }

  return (await response.json()) as GitHubRepo[];
}

export interface GitHubBranch {
  name: string;
  commit: { sha: string };
}

export async function fetchGitHubBranches(
  token: string,
  fullName: string
): Promise<GitHubBranch[]> {
  const response = await fetch(`${GITHUB_API_BASE}/repos/${fullName}/branches`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch GitHub branches.");
  }

  return (await response.json()) as GitHubBranch[];
}

export interface GitHubTreeItem {
  path: string;
  mode: string;
  type: "blob" | "tree";
  sha: string;
  size?: number;
  url: string;
}

export interface GitHubTree {
  sha: string;
  url: string;
  tree: GitHubTreeItem[];
  truncated: boolean;
}

export async function fetchRepoTree(
  token: string,
  fullName: string,
  branch: string = "main"
): Promise<GitHubTree> {
  const response = await fetch(
    `${GITHUB_API_BASE}/repos/${fullName}/git/trees/${branch}?recursive=1`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch repository tree.");
  }

  return (await response.json()) as GitHubTree;
}

export async function fetchFileContent(
  token: string,
  fullName: string,
  filePath: string,
  branch: string = "main"
): Promise<string> {
  const response = await fetch(
    `${GITHUB_API_BASE}/repos/${fullName}/contents/${filePath}?ref=${branch}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch file: ${filePath}`);
  }

  const data = (await response.json()) as { content: string; encoding: string };
  
  if (data.encoding === "base64") {
    return Buffer.from(data.content, "base64").toString("utf-8");
  }
  
  return data.content;
}

// Get testable files from a repository (source code files)
export function getTestableFiles(tree: GitHubTree): GitHubTreeItem[] {
  const testableExtensions = [
    ".ts", ".tsx", ".js", ".jsx", // JavaScript/TypeScript
    ".py",                        // Python
    ".go",                        // Go
    ".java",                      // Java
    ".cs",                        // C#
    ".rb",                        // Ruby
    ".rs",                        // Rust
  ];
  
  const excludePatterns = [
    /node_modules\//,
    /\.test\./,
    /\.spec\./,
    /test_/,
    /_test\./,
    /tests?\//,
    /\.d\.ts$/,
    /\.config\./,
    /\.min\./,
  ];
  
  return tree.tree.filter((item) => {
    if (item.type !== "blob") return false;
    
    const hasTestableExt = testableExtensions.some((ext) => item.path.endsWith(ext));
    if (!hasTestableExt) return false;
    
    const isExcluded = excludePatterns.some((pattern) => pattern.test(item.path));
    return !isExcluded;
  });
}
