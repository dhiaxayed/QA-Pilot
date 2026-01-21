import { createHash } from "crypto";

export interface TestResult {
  name: string;
  status: "passed" | "failed" | "skipped";
  duration: number;
  errorMessage?: string;
  stack?: string;
}

export interface TestSuiteResult {
  name: string;
  tests: TestResult[];
  duration: number;
}

export interface TestReport {
  id: string;
  timestamp: string;
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    skippedTests: number;
    passRate: number;
    totalDuration: number;
  };
  suites: TestSuiteResult[];
  coverage?: {
    lines: number;
    functions: number;
    branches: number;
    statements: number;
  };
  recommendations: string[];
  codeQuality: {
    score: number;
    issues: Array<{
      type: "warning" | "error" | "info";
      message: string;
      suggestion?: string;
    }>;
  };
  qualityGates: Array<{
    label: string;
    status: "pass" | "warn" | "fail";
    details?: string;
  }>;
  stability: {
    score: number;
    signals: Array<{
      type: "risk" | "info";
      message: string;
    }>;
  };
  coverageGaps: string[];
}

function createSeededRandom(seed: string): () => number {
  const hash = createHash("sha256").update(seed).digest();
  let state =
    hash.readUInt32LE(0) ^
    hash.readUInt32LE(4) ^
    hash.readUInt32LE(8) ^
    hash.readUInt32LE(12);

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getStatusScore(score: number, penalty: number): number {
  return Math.max(0, Math.min(100, score - penalty));
}

// Analyze test code to generate a mock report (simulated execution)
export function analyzeTestCode(testCode: string, sourceCode: string): TestReport {
  const reportId = createHash("sha256")
    .update(testCode)
    .update(sourceCode)
    .digest("hex")
    .slice(0, 12);
  const timestamp = new Date().toISOString();
  
  // Parse test cases from the code
  const testMatches = testCode.match(/(?:it|test)\s*\(\s*['"`]([^'"`]+)['"`]/g) || [];
  const describeMatches = testCode.match(/describe\s*\(\s*['"`]([^'"`]+)['"`]/g) || [];
  
  const testNames = testMatches.map(match => {
    const nameMatch = match.match(/['"`]([^'"`]+)['"`]/);
    return nameMatch ? nameMatch[1] : "Unknown test";
  });
  
  const suiteNames = describeMatches.map(match => {
    const nameMatch = match.match(/['"`]([^'"`]+)['"`]/);
    return nameMatch ? nameMatch[1] : "Test Suite";
  });
  
  const seededRandom = createSeededRandom(`${testCode}:${sourceCode}`);

  // Simulate deterministic test execution results
  const tests: TestResult[] = testNames.map((name, index) => {
    // Simulate ~88% pass rate with deterministic durations
    const random = seededRandom();
    const status: "passed" | "failed" | "skipped" =
      random > 0.12 ? "passed" : random > 0.08 ? "failed" : "skipped";

    const duration = Math.floor(seededRandom() * 120) + 10;

    return {
      name,
      status,
      duration,
      ...(status === "failed" && {
        errorMessage: "AssertionError: Expected value to match",
        stack: `at Object.<anonymous> (test.ts:${(index + 1) * 10}:5)`,
      }),
    };
  });
  
  const passedTests = tests.filter(t => t.status === "passed").length;
  const failedTests = tests.filter(t => t.status === "failed").length;
  const skippedTests = tests.filter(t => t.status === "skipped").length;
  const totalDuration = tests.reduce((sum, t) => sum + t.duration, 0);
  
  // Analyze code quality
  const issues: TestReport["codeQuality"]["issues"] = [];
  
  // Check for common patterns
  if (!testCode.includes("describe")) {
    issues.push({
      type: "warning",
      message: "Tests are not grouped in describe blocks",
      suggestion: "Group related tests using describe() for better organization"
    });
  }
  
  if (!testCode.includes("beforeEach") && !testCode.includes("beforeAll")) {
    issues.push({
      type: "info",
      message: "No setup hooks found",
      suggestion: "Consider using beforeEach/beforeAll for common test setup"
    });
  }
  
  if (testCode.includes("any") || testCode.includes("// @ts-ignore")) {
    issues.push({
      type: "warning",
      message: "Type safety issues detected",
      suggestion: "Avoid using 'any' type and @ts-ignore comments"
    });
  }
  
  if (testNames.length < 3) {
    issues.push({
      type: "warning",
      message: "Low test coverage - only " + testNames.length + " tests found",
      suggestion: "Add more test cases to cover edge cases and error scenarios"
    });
  }
  
  // Check for assertions
  const assertionCount = (testCode.match(/expect\(|assert\(/g) || []).length;
  if (assertionCount < testNames.length) {
    issues.push({
      type: "error",
      message: "Some tests may be missing assertions",
      suggestion: "Ensure each test has at least one assertion"
    });
  }
  
  // Calculate code quality score
  let score = 100;
  issues.forEach(issue => {
    if (issue.type === "error") score -= 15;
    else if (issue.type === "warning") score -= 10;
    else score -= 5;
  });
  score = Math.max(0, score);
  
  // Generate recommendations
  const recommendations: string[] = [];
  
  if (passedTests < tests.length * 0.9) {
    recommendations.push("Some tests are failing. Review the error messages and fix the issues.");
  }
  
  if (!testCode.includes("mock") && !testCode.includes("jest.fn") && !testCode.includes("vi.fn")) {
    recommendations.push("Consider using mocks to isolate unit tests from external dependencies.");
  }
  
  if (!testCode.includes("async") && !testCode.includes("await")) {
    recommendations.push("No async tests detected. If your code has async operations, add async test cases.");
  }
  
  // Estimate coverage based on source code analysis
  const sourceLines = sourceCode.split("\n").filter(l => l.trim() && !l.trim().startsWith("//")).length;
  const sourceFunctions = (sourceCode.match(/function\s+\w+|const\s+\w+\s*=\s*(?:async\s*)?\(|=>\s*{/g) || []).length;
  
  const estimatedCoverage = {
    lines: Math.min(95, Math.floor((testNames.length / Math.max(1, sourceLines / 10)) * 100)),
    functions: Math.min(100, Math.floor((testNames.length / Math.max(1, sourceFunctions)) * 100)),
    branches: Math.min(85, Math.floor((assertionCount / Math.max(1, testNames.length * 2)) * 100)),
    statements: Math.min(90, Math.floor((testNames.length / Math.max(1, sourceLines / 8)) * 100))
  };
  
  const hasOnly = /\b(?:it|test|describe)\.only\b|\bfit\b|\bfdescribe\b/.test(testCode);
  const hasSkip = /\b(?:it|test|describe)\.skip\b|\bxit\b|\bxdescribe\b/.test(testCode);
  const hasDescribe = /\bdescribe\s*\(/.test(testCode);
  const hasAssertions = assertionCount > 0;
  const hasSetup = /\bbefore(?:All|Each)\s*\(/.test(testCode);
  const usesMocks =
    /\b(jest|vi|sinon)\.(mock|spyOn|stub)\b|\bmock\(|\bstub\(|\bspyOn\(|\bmsw\b|\bnock\b/.test(testCode);
  const usesTimers =
    /\b(setTimeout|setInterval|advanceTimersByTime|runAllTimers|fakeTimers|clock\.tick|sleep|waitFor|delay)\b/.test(
      testCode
    );
  const usesRandom =
    /\b(Math\.random|Date\.now|new Date\(|performance\.now|crypto\.randomUUID)\b/.test(testCode);
  const usesNetwork =
    /\b(fetch|axios|superagent|request|got|graphql|graphql-request)\b/.test(testCode);

  const qualityGates: TestReport["qualityGates"] = [
    {
      label: "No focused tests",
      status: hasOnly ? "fail" : "pass",
      details: hasOnly
        ? "Remove .only/fit/fdescribe to run the full suite."
        : "All tests run by default.",
    },
    {
      label: "No skipped tests",
      status: hasSkip ? "warn" : "pass",
      details: hasSkip
        ? "Skipped tests hide coverage gaps."
        : "No skipped tests detected.",
    },
    {
      label: "Assertions present",
      status: hasAssertions ? "pass" : "fail",
      details: hasAssertions
        ? `${assertionCount} assertion(s) found.`
        : "Add assertions to validate behavior.",
    },
    {
      label: "Tests organized in suites",
      status: hasDescribe ? "pass" : "warn",
      details: hasDescribe
        ? "Tests are grouped in describe() blocks."
        : "Group related tests with describe().",
    },
    {
      label: "External dependencies mocked",
      status: usesNetwork && !usesMocks ? "warn" : "pass",
      details: usesNetwork && !usesMocks
        ? "Network calls detected without mocks."
        : "Mocks detected or no external calls.",
    },
    {
      label: "Deterministic inputs",
      status: usesRandom ? "warn" : "pass",
      details: usesRandom
        ? "Random/time values can introduce flakiness."
        : "No randomness detected.",
    },
    {
      label: "Setup hooks present",
      status: hasSetup ? "pass" : "warn",
      details: hasSetup
        ? "beforeAll/beforeEach hooks found."
        : "Consider shared setup for repeated arrangements.",
    },
  ];

  const stabilitySignals: TestReport["stability"]["signals"] = [];
  let stabilityScore = 100;

  if (hasOnly) {
    stabilitySignals.push({
      type: "risk",
      message: "Focused tests detected (.only/fit/fdescribe).",
    });
    stabilityScore = getStatusScore(stabilityScore, 20);
  }

  if (hasSkip) {
    stabilitySignals.push({
      type: "risk",
      message: "Skipped tests detected (.skip/xit/xdescribe).",
    });
    stabilityScore = getStatusScore(stabilityScore, 12);
  }

  if (usesTimers) {
    stabilitySignals.push({
      type: "risk",
      message: "Timer-based waits can lead to flaky results.",
    });
    stabilityScore = getStatusScore(stabilityScore, 12);
  }

  if (usesRandom) {
    stabilitySignals.push({
      type: "risk",
      message: "Random/time-dependent values can be nondeterministic.",
    });
    stabilityScore = getStatusScore(stabilityScore, 12);
  }

  if (usesNetwork && !usesMocks) {
    stabilitySignals.push({
      type: "risk",
      message: "External calls detected without mocks.",
    });
    stabilityScore = getStatusScore(stabilityScore, 15);
  }

  if (!hasAssertions || assertionCount < testNames.length) {
    stabilitySignals.push({
      type: "info",
      message: "Some tests may lack assertions.",
    });
    stabilityScore = getStatusScore(stabilityScore, 8);
  }

  if (testNames.length === 0) {
    stabilitySignals.push({
      type: "risk",
      message: "No test cases detected in the generated code.",
    });
    stabilityScore = getStatusScore(stabilityScore, 30);
  }

  const sourceHasAsync = /\basync\b|\bawait\b|Promise/.test(sourceCode);
  const sourceHasThrow = /\bthrow\b/.test(sourceCode);
  const sourceHasTryCatch = /\btry\b|\bcatch\b/.test(sourceCode);
  const sourceHasBranches = /\bif\b|\bswitch\b|\bcase\b|\?\:|\?\./.test(sourceCode);
  const sourceHasNullish = /\bnull\b|\bundefined\b|\?\./.test(sourceCode);
  const sourceHasDates = /\bDate\b|new Date\(|Date\.now/.test(sourceCode);
  const sourceHasExternalIO =
    /\b(fetch|axios|request|fs\.|http\.|https\.|db\.|sql|redis)\b/.test(sourceCode);
  const sourceHasNumbers = /\bMath\.\w+|parseInt|parseFloat/.test(sourceCode);

  const testHasAsync = /\basync\b|\bawait\b|\bresolves\b|\brejects\b/.test(testCode);
  const testHasThrows = /\btoThrow\b|\bthrows\b|\brejects\b/.test(testCode);
  const testHasNullish = /\bnull\b|\bundefined\b/.test(testCode);
  const testHasTimeControls =
    /\buseFakeTimers\b|\badvanceTimers\b|\bsetSystemTime\b/.test(testCode);

  const coverageGaps: string[] = [];
  const addGap = (gap: string) => {
    if (!coverageGaps.includes(gap)) coverageGaps.push(gap);
  };

  if (sourceHasAsync && !testHasAsync) {
    addGap("Async behavior (resolves/rejects) coverage");
  }
  if ((sourceHasThrow || sourceHasTryCatch) && !testHasThrows) {
    addGap("Error-handling paths (throws/rejects) coverage");
  }
  if (sourceHasBranches && testNames.length < 3) {
    addGap("Conditional branch combinations and edge cases");
  }
  if (sourceHasNullish && !testHasNullish) {
    addGap("Null/undefined inputs and optional paths");
  }
  if (sourceHasDates && !testHasTimeControls) {
    addGap("Time-dependent logic using fixed clocks");
  }
  if (sourceHasExternalIO && !usesMocks) {
    addGap("External I/O behaviors with mocks/stubs");
  }
  if (sourceHasNumbers && assertionCount < testNames.length) {
    addGap("Numeric boundary values and precision cases");
  }

  // Create test suites
  const suites: TestSuiteResult[] = suiteNames.length > 0
    ? suiteNames.map((name, idx) => ({
        name,
        tests: tests.slice(
          Math.floor(idx * tests.length / suiteNames.length),
          Math.floor((idx + 1) * tests.length / suiteNames.length)
        ),
        duration: 0
      }))
    : [{
        name: "Default Suite",
        tests,
        duration: totalDuration
      }];
  
  // Update suite durations
  suites.forEach(suite => {
    suite.duration = suite.tests.reduce((sum, t) => sum + t.duration, 0);
  });
  
  return {
    id: reportId,
    timestamp,
    summary: {
      totalTests: tests.length,
      passedTests,
      failedTests,
      skippedTests,
      passRate: tests.length > 0 ? Math.round((passedTests / tests.length) * 100) : 0,
      totalDuration
    },
    suites,
    coverage: estimatedCoverage,
    recommendations,
    codeQuality: {
      score,
      issues
    },
    qualityGates,
    stability: {
      score: stabilityScore,
      signals: stabilitySignals,
    },
    coverageGaps
  };
}

// Generate a detailed analysis report based on AI-generated tests
export function generateDetailedReport(
  testCode: string, 
  sourceCode: string, 
  filePath: string
): TestReport {
  const report = analyzeTestCode(testCode, sourceCode);
  
  // Add file-specific recommendations
  if (filePath.includes("page.tsx") || filePath.includes("page.ts")) {
    report.recommendations.push("Consider adding integration tests for page navigation and data fetching.");
  }
  
  if (filePath.includes("api") || filePath.includes("route")) {
    report.recommendations.push("Add tests for different HTTP methods, error responses, and authentication.");
  }
  
  if (filePath.includes("component") || filePath.includes("ui")) {
    report.recommendations.push("Consider using @testing-library/react for component interaction tests.");
  }
  
  return report;
}
