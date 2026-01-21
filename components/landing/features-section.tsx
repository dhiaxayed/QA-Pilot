import {
  Sparkles,
  GitPullRequest,
  BarChart3,
  Shield,
  Zap,
  Code2,
  Terminal,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    icon: Sparkles,
    title: "AI-Powered Analysis",
    description:
      "Our agent understands your code architecture, identifies functional flows, and generates tests that actually matter.",
  },
  {
    icon: GitPullRequest,
    title: "Automatic PRs",
    description:
      "Tests are delivered as ready-to-merge pull requests with full documentation and coverage reports.",
  },
  {
    icon: BarChart3,
    title: "Coverage Reports",
    description:
      "Track functional coverage over time. Know exactly which endpoints and scenarios are tested.",
  },
  {
    icon: Shield,
    title: "Zero Flaky Tests",
    description:
      "We use deterministic seeds, proper waits, and smart mocking to ensure tests are stable and reliable.",
  },
  {
    icon: Zap,
    title: "Instant Results",
    description:
      "Generate tests for your entire codebase in minutes, not hours. Watch coverage improve in real-time.",
  },
  {
    icon: Code2,
    title: "Framework Agnostic",
    description:
      "Works with Jest, PyTest, Playwright, Cypress, JUnit, and more. Auto-detects your stack.",
  },
  {
    icon: Terminal,
    title: "CLI & GitHub App",
    description:
      "Use our CLI for local development or install the GitHub App for automated test generation on every PR.",
  },
  {
    icon: CheckCircle2,
    title: "PR Commands",
    description:
      "Use /generate-tests, /regen-tests, or /coverage directly in PR comments for instant action.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Everything you need to ship with confidence
          </h2>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">
            From code analysis to test generation to coverage reporting, we've
            got you covered.
          </p>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:bg-card/80"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
