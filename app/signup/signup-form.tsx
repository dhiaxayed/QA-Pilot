"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Github, Loader2, Check } from "lucide-react";
import { signupAction } from "@/app/actions/auth";

const initialState = {};

export default function SignupForm() {
  const [state, formAction, isPending] = useActionState(signupAction, initialState);

  const benefits = [
    "AI-powered test generation",
    "Automatic PR creation",
    "Coverage reports & analytics",
    "Zero flaky tests guaranteed",
  ];

  return (
    <div className="flex min-h-screen bg-background">
      {/* Left side - Form */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <Link href="/" className="inline-flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <span className="font-mono text-lg font-bold text-primary-foreground">
                  TP
                </span>
              </div>
              <span className="text-xl font-semibold text-foreground">
                TestPilot
              </span>
            </Link>
            <h1 className="mt-6 text-2xl font-bold text-foreground">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Start generating tests for your codebase in minutes
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <Button
              variant="outline"
              className="w-full gap-2 bg-transparent"
              asChild
            >
              <Link href="/api/github/oauth/start?mode=signup">
                <Github className="h-4 w-4" />
                Sign up with GitHub
              </Link>
            </Button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">
                  Or continue with email
                </span>
              </div>
            </div>

            <form action={formAction} className="space-y-4">
              <input type="hidden" name="plan" value="free" />

              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Your name"
                  required
                  autoComplete="name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Create a password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                <p className="text-xs text-muted-foreground">
                  Must be at least 8 characters
                </p>
              </div>

              {state?.error && (
                <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {state.error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>

            <p className="mt-4 text-center text-xs text-muted-foreground">
              By signing up, you agree to our{" "}
              <Link href="/terms" className="text-primary hover:underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-primary hover:underline">
                Privacy Policy
              </Link>
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Right side - Benefits */}
      <div className="hidden flex-1 items-center justify-center border-l border-border bg-secondary/30 lg:flex">
        <div className="max-w-md px-8">
          <h2 className="text-3xl font-bold text-foreground">
            Ship with confidence
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Join thousands of developers using TestPilot to automatically
            generate tests for their codebases.
          </p>

          <ul className="mt-8 space-y-4">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-center gap-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                  <Check className="h-4 w-4 text-primary" />
                </div>
                <span className="text-foreground">{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="mt-12 rounded-xl border border-border bg-card p-6">
            <p className="text-sm italic text-muted-foreground">
              "TestPilot saved us weeks of work writing tests. The AI
              understands our codebase better than we expected and generates
              high-quality functional tests."
            </p>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                JD
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">John Doe</p>
                <p className="text-xs text-muted-foreground">
                  Senior Engineer at TechCorp
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
