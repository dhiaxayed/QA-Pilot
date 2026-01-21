"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Github, Play } from "lucide-react";
import Link from "next/link";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 lg:pt-40 lg:pb-32">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[500px] w-[800px] rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="text-sm text-muted-foreground">
              Now with GPT-4 powered test generation
            </span>
          </div>

          <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            AI-Powered Test Generation for Your Codebase
          </h1>

          <p className="mt-6 text-pretty text-lg leading-relaxed text-muted-foreground lg:text-xl">
            Connect your repo, and let our AI agent analyze your code, identify
            functional flows, and generate production-ready tests. Zero flaky
            tests. Instant coverage reports.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/signup">
              <Button size="lg" className="gap-2">
                <Github className="h-4 w-4" />
                Connect with GitHub
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" className="gap-2 bg-transparent">
              <Play className="h-4 w-4" />
              Watch Demo
            </Button>
          </div>

          <div className="mt-12 flex items-center justify-center gap-8 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <svg
                className="h-4 w-4 text-primary"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              Free tier available
            </div>
            <div className="flex items-center gap-2">
              <svg
                className="h-4 w-4 text-primary"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              No credit card required
            </div>
            <div className="flex items-center gap-2">
              <svg
                className="h-4 w-4 text-primary"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              Setup in 2 minutes
            </div>
          </div>
        </div>

        {/* Code Preview */}
        <div className="mt-16 rounded-xl border border-border bg-card p-1 shadow-2xl">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <div className="flex gap-1.5">
              <div className="h-3 w-3 rounded-full bg-destructive/50" />
              <div className="h-3 w-3 rounded-full bg-warning/50" />
              <div className="h-3 w-3 rounded-full bg-primary/50" />
            </div>
            <span className="ml-2 text-sm text-muted-foreground">
              terminal
            </span>
          </div>
          <div className="p-4 font-mono text-sm">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">$</span>
              <span className="text-foreground">
                testpilot generate --api ./src/api
              </span>
            </div>
            <div className="mt-4 space-y-2 text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="text-primary">{">"}</span>
                <span>Analyzing codebase structure...</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-primary">{">"}</span>
                <span>Found 24 API endpoints, 8 services, 12 models</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-primary">{">"}</span>
                <span>Generating functional tests...</span>
              </div>
              <div className="mt-4 flex items-center gap-2 text-primary">
                <svg
                  className="h-4 w-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Generated 156 tests (87% functional coverage)</span>
              </div>
              <div className="flex items-center gap-2 text-primary">
                <svg
                  className="h-4 w-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>PR #42 created: "Add functional tests for API"</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
