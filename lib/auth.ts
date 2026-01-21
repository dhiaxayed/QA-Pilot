import { cookies } from "next/headers";
import { query, queryOne } from "./db";
import bcrypt from "bcryptjs";

export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  plan: string;
  github_id: string | null;
  github_username: string | null;
  github_access_token: string | null;
  company: string | null;
  timezone: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface Session {
  id: string;
  user_id: string;
  expires_at: Date;
  created_at: Date;
}

const SESSION_COOKIE_NAME = "testpilot_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// Hash password using bcrypt
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Verify password
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Generate a secure session ID
function generateSessionId(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
    ""
  );
}

// Create a new session for a user
export async function createSession(userId: string): Promise<string> {
  const sessionId = generateSessionId();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await query(
    `INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)`,
    [sessionId, userId, expiresAt.toISOString()]
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });

  return sessionId;
}

// Get current session from cookies
export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionId) return null;

  const session = await queryOne<Session>(
    `SELECT * FROM sessions WHERE id = $1 AND expires_at > NOW()`,
    [sessionId]
  );

  return session;
}

// Get current authenticated user
export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  if (!session) return null;

  const user = await queryOne<User>(`SELECT * FROM users WHERE id = $1`, [
    session.user_id,
  ]);

  return user;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  return queryOne<User>(`SELECT * FROM users WHERE email = $1`, [email]);
}

export async function getUserByGitHubId(
  githubId: string
): Promise<User | null> {
  return queryOne<User>(`SELECT * FROM users WHERE github_id = $1`, [githubId]);
}

// Require authentication - throws if not authenticated
export async function requireAuth(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

// Delete session (logout)
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (sessionId) {
    await query(`DELETE FROM sessions WHERE id = $1`, [sessionId]);
    cookieStore.delete(SESSION_COOKIE_NAME);
  }
}

// Create a new user
export async function createUser(
  email: string,
  password: string,
  name: string,
  plan: string = "free"
): Promise<User> {
  const passwordHash = await hashPassword(password);

  const user = await queryOne<User>(
    `INSERT INTO users (email, password_hash, name, plan)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [email, passwordHash, name, plan]
  );

  if (!user) {
    throw new Error("Failed to create user");
  }

  // Create initial subscription
  await query(
    `INSERT INTO subscriptions (user_id, plan, status, current_period_start, current_period_end)
     VALUES ($1, $2, 'active', NOW(), NOW() + INTERVAL '1 month')`,
    [user.id, plan]
  );

  // Ensure notification defaults exist
  await query(
    `INSERT INTO notification_settings (user_id)
     VALUES ($1)
     ON CONFLICT (user_id) DO NOTHING`,
    [user.id]
  );

  return user;
}

// Login user
export async function loginUser(
  email: string,
  password: string
): Promise<User | null> {
  const user = await queryOne<User & { password_hash: string }>(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );

  if (!user) return null;

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return null;

  await createSession(user.id);

  return user;
}

// Update user
export async function updateUser(
  userId: string,
  data: Partial<Pick<User, "name" | "email" | "avatar_url" | "company" | "timezone">>
): Promise<User | null> {
  const updates: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (data.name !== undefined) {
    updates.push(`name = $${paramIndex++}`);
    values.push(data.name);
  }
  if (data.email !== undefined) {
    updates.push(`email = $${paramIndex++}`);
    values.push(data.email);
  }
  if (data.avatar_url !== undefined) {
    updates.push(`avatar_url = $${paramIndex++}`);
    values.push(data.avatar_url);
  }
  if (data.company !== undefined) {
    updates.push(`company = $${paramIndex++}`);
    values.push(data.company);
  }
  if (data.timezone !== undefined) {
    updates.push(`timezone = $${paramIndex++}`);
    values.push(data.timezone);
  }

  if (updates.length === 0) return null;

  updates.push(`updated_at = NOW()`);
  values.push(userId);

  const user = await queryOne<User>(
    `UPDATE users SET ${updates.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
    values
  );

  return user;
}

export async function updateGitHubAuth(
  userId: string,
  data: {
    github_id?: string | null;
    github_username?: string | null;
    github_access_token?: string | null;
  }
): Promise<User | null> {
  const updates: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (data.github_id !== undefined) {
    updates.push(`github_id = $${paramIndex++}`);
    values.push(data.github_id);
  }
  if (data.github_username !== undefined) {
    updates.push(`github_username = $${paramIndex++}`);
    values.push(data.github_username);
  }
  if (data.github_access_token !== undefined) {
    updates.push(`github_access_token = $${paramIndex++}`);
    values.push(data.github_access_token);
  }

  if (updates.length === 0) return null;

  updates.push(`updated_at = NOW()`);
  values.push(userId);

  return queryOne<User>(
    `UPDATE users SET ${updates.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
    values
  );
}

export async function clearGitHubAuth(userId: string): Promise<void> {
  await query(
    `UPDATE users
     SET github_id = NULL, github_username = NULL, github_access_token = NULL, updated_at = NOW()
     WHERE id = $1`,
    [userId]
  );
}

// Update password
export async function updatePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<boolean> {
  const user = await queryOne<{ password_hash: string }>(
    `SELECT password_hash FROM users WHERE id = $1`,
    [userId]
  );

  if (!user) return false;

  const valid = await verifyPassword(currentPassword, user.password_hash);
  if (!valid) return false;

  const newHash = await hashPassword(newPassword);
  await query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
    newHash,
    userId,
  ]);

  return true;
}
