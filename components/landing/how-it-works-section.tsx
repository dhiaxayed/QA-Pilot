import { GitBranch, Cpu, FileCode, CheckCircle } from "lucide-react";

const steps = [
  {
    step: "01",
    icon: GitBranch,
    title: "Connect Your Repo",
    description:
      "Install our GitHub App or connect via CLI. We securely analyze your codebase structure without storing your code.",
  },
  {
    step: "02",
    icon: Cpu,
    title: "AI Analysis",
    description:
      "Our agent maps your functional flows - API endpoints, UI components, CLI commands - and identifies test scenarios.",
  },
  {
    step: "03",
    icon: FileCode,
    title: "Generate Tests",
    description:
      "Production-ready tests are generated covering happy paths, edge cases, and error scenarios. No flaky tests guaranteed.",
  },
  {
    step: "04",
    icon: CheckCircle,
    title: "Review & Merge",
    description:
      "Tests arrive as a PR with full documentation, coverage report, and explanations. Review, tweak if needed, and merge.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-y border-border bg-secondary/30 py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            How it works
          </h2>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">
            From zero to full test coverage in four simple steps.
          </p>
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={step.step} className="relative">
              {index < steps.length - 1 && (
                <div className="absolute top-12 left-1/2 hidden h-0.5 w-full bg-border lg:block" />
              )}
              <div className="relative flex flex-col items-center text-center">
                <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-2xl border border-border bg-card">
                  <step.icon className="h-10 w-10 text-primary" />
                </div>
                <span className="mt-4 text-sm font-medium text-primary">
                  Step {step.step}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
