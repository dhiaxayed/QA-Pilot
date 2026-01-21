"use server";

import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import {
  createUser,
  loginUser,
  deleteSession,
  getCurrentUser,
  updateUser,
  updatePassword,
} from "@/lib/auth";
import { logActivity } from "@/lib/analytics";

// Example function using Neon tagged template literal
export async function getData() {
  const sql = neon(process.env.DATABASE_URL!);
  const data = await sql`SELECT NOW() as current_time`;
  return data;
}

export interface AuthState {
  error?: string;
  success?: boolean;
}

export async function signupAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const name = formData.get("name") as string;
  const plan = (formData.get("plan") as string) || "free";

  if (!email || !password || !name) {
    return { error: "All fields are required" };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters" };
  }

  try {
    const user = await createUser(email, password, name, plan);

    await logActivity({
      user_id: user.id,
      action: "signup",
      description: `Created account with ${plan} plan`,
    });

    // Auto-login after signup
    await loginUser(email, password);
  } catch (error) {
    console.error("Signup error:", error);
    if (error instanceof Error && error.message.includes("duplicate")) {
      return { error: "Email already registered" };
    }
    return { error: "Failed to create account" };
  }

  redirect("/dashboard");
}

export async function loginAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  try {
    const user = await loginUser(email, password);

    if (!user) {
      return { error: "Invalid email or password" };
    }

    await logActivity({
      user_id: user.id,
      action: "login",
      description: "Logged in",
    });
  } catch {
    return { error: "Login failed" };
  }

  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();

  if (user) {
    await logActivity({
      user_id: user.id,
      action: "logout",
      description: "Logged out",
    });
  }

  await deleteSession();
  redirect("/login");
}

export async function updateProfileAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Not authenticated" };
  }

  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const company = formData.get("company") as string;
  const timezone = formData.get("timezone") as string;

  try {
    await updateUser(user.id, { name, email, company, timezone });

    await logActivity({
      user_id: user.id,
      action: "profile_update",
      description: "Updated profile information",
    });

    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message.includes("duplicate")) {
      return { error: "Email already in use" };
    }
    return { error: "Failed to update profile" };
  }
}

export async function changePasswordAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Not authenticated" };
  }

  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "All fields are required" };
  }

  if (newPassword !== confirmPassword) {
    return { error: "New passwords do not match" };
  }

  if (newPassword.length < 8) {
    return { error: "Password must be at least 8 characters" };
  }

  try {
    const success = await updatePassword(user.id, currentPassword, newPassword);

    if (!success) {
      return { error: "Current password is incorrect" };
    }

    await logActivity({
      user_id: user.id,
      action: "password_change",
      description: "Changed password",
    });

    return { success: true };
  } catch {
    return { error: "Failed to change password" };
  }
}
