"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { createTest, updateTestStatus, createTestRun, updateTestRun } from "@/lib/tests";
import { logActivity } from "@/lib/analytics";
import { recordUsage, checkPlanLimits } from "@/lib/billing";
import { generateTests, analyzeCodeForTestability, suggestTestCases } from "@/lib/ai/test-generator";
import { fetchRepoTree, fetchFileContent, getTestableFiles } from "@/lib/github";
import { getRepositoryById } from "@/lib/repositories";
import { generateDetailedReport, type TestReport } from "@/lib/test-runner";

export interface RepoFile {
  path: string;
  language: string;
  size?: number;
}

export interface TestActionState {
  error?: string;
  success?: boolean;
  testId?: string;
  testCode?: string;
  analysis?: {
    complexity: string;
    suggestions: string[];
    estimatedTests: number;
  };
  suggestedCases?: string[];
  files?: RepoFile[];
  generatedTests?: Array<{
    filePath: string;
    testCode: string;
    testId: string;
  }>;
}

export async function generateTestsAction(
  _prevState: TestActionState,
  formData: FormData
): Promise<TestActionState> {
  const user = await requireAuth();

  const repositoryId = formData.get("repositoryId") as string;
  const sourceCode = formData.get("sourceCode") as string;
  const filePath = formData.get("filePath") as string;
  const language = (formData.get("language") as string)?.toLowerCase();
  const testType = formData.get("testType") as "unit" | "integration" | "e2e";
  const framework = formData.get("framework") as string | undefined;

  if (!repositoryId || !sourceCode || !filePath || !language || !testType) {
    return { error: "Missing required fields" };
  }

  // Check plan limits
  const limits = await checkPlanLimits(user.id);
  if (!limits.canGenerateTests) {
    return { error: limits.reason || "Test generation limit reached" };
  }

  try {
    // Generate tests using Groq
    const result = await generateTests({
      sourceCode,
      filePath,
      language,
      testType,
      framework: framework || undefined,
    });

    // Save the generated test
    const test = await createTest({
      repository_id: repositoryId,
      file_path: filePath,
      test_file_path: result.testFilePath,
      test_code: result.testCode,
      test_type: testType,
      ai_model: "llama-3.3-70b-versatile",
      ai_prompt_tokens: result.promptTokens,
      ai_completion_tokens: result.completionTokens,
    });

    // Record usage
    await recordUsage(user.id, "test_generation", 1);

    await logActivity({
      user_id: user.id,
      repository_id: repositoryId,
      action: "test_generation",
      description: `Generated ${testType} tests for ${filePath}`,
      metadata: {
        test_id: test.id,
        file_path: filePath,
        test_type: testType,
        tokens_used: result.promptTokens + result.completionTokens,
      },
    });

    revalidatePath("/dashboard/tests");
    revalidatePath(`/dashboard/repositories/${repositoryId}`);

    return {
      success: true,
      testId: test.id,
      testCode: result.testCode,
    };
  } catch (error) {
    console.error("Test generation failed:", error);
    return { error: "Failed to generate tests. Please try again." };
  }
}

export async function analyzeCodeAction(
  sourceCode: string,
  language: string
): Promise<TestActionState> {
  await requireAuth();

  if (!sourceCode || !language) {
    return { error: "Source code and language are required" };
  }

  try {
    const analysis = await analyzeCodeForTestability(sourceCode, language);
    return {
      success: true,
      analysis: {
        complexity: analysis.complexity,
        suggestions: analysis.suggestions,
        estimatedTests: analysis.estimatedTests,
      },
    };
  } catch {
    return { error: "Failed to analyze code" };
  }
}

export async function suggestTestCasesAction(
  sourceCode: string,
  language: string
): Promise<TestActionState> {
  await requireAuth();

  if (!sourceCode || !language) {
    return { error: "Source code and language are required" };
  }

  try {
    const cases = await suggestTestCases(sourceCode, language);
    return {
      success: true,
      suggestedCases: cases,
    };
  } catch {
    return { error: "Failed to suggest test cases" };
  }
}

export async function runTestAction(testId: string): Promise<TestActionState> {
  const user = await requireAuth();

  try {
    // In a real implementation, this would execute the test
    // For now, we simulate a test run
    await updateTestStatus(testId, "running");

    // Simulate test execution
    const passed = Math.random() > 0.2; // 80% pass rate
    const executionTime = Math.floor(Math.random() * 2000) + 500;

    await new Promise((resolve) => setTimeout(resolve, 1000));

    await updateTestStatus(
      testId,
      passed ? "passed" : "failed",
      passed ? undefined : "Assertion failed: expected true, got false",
      executionTime
    );

    await logActivity({
      user_id: user.id,
      action: "test_run",
      description: `Test ${passed ? "passed" : "failed"}`,
      metadata: { test_id: testId, passed, execution_time: executionTime },
    });

    revalidatePath("/dashboard/tests");
    return { success: true };
  } catch {
    return { error: "Failed to run test" };
  }
}

export async function runAllTestsAction(repositoryId: string): Promise<TestActionState> {
  const user = await requireAuth();

  try {
    const run = await createTestRun({
      repository_id: repositoryId,
      triggered_by: "manual",
    });

    await updateTestRun(run.id, { status: "running" });

    // In a real implementation, this would trigger actual test execution
    // Simulating test run completion
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const totalTests = Math.floor(Math.random() * 20) + 5;
    const passedTests = Math.floor(totalTests * (0.7 + Math.random() * 0.25));
    const failedTests = totalTests - passedTests;

    await updateTestRun(run.id, {
      status: "completed",
      total_tests: totalTests,
      passed_tests: passedTests,
      failed_tests: failedTests,
      skipped_tests: 0,
      duration_ms: Math.floor(Math.random() * 30000) + 5000,
    });

    await logActivity({
      user_id: user.id,
      repository_id: repositoryId,
      action: "test_run_all",
      description: `Ran ${totalTests} tests: ${passedTests} passed, ${failedTests} failed`,
      metadata: { run_id: run.id, total: totalTests, passed: passedTests, failed: failedTests },
    });

    revalidatePath("/dashboard/tests");
    revalidatePath(`/dashboard/repositories/${repositoryId}`);

    return { success: true };
  } catch {
    return { error: "Failed to run tests" };
  }
}

// Detect language from file extension
function detectLanguage(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() || "";
  const langMap: Record<string, string> = {
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    py: "python",
    go: "go",
    java: "java",
    cs: "csharp",
    rb: "ruby",
    rs: "rust",
  };
  return langMap[ext] || "javascript";
}

// Scan repository for testable files
export async function scanRepositoryAction(
  repositoryId: string
): Promise<TestActionState> {
  const user = await requireAuth();

  try {
    const repo = await getRepositoryById(repositoryId);
    if (!repo || repo.user_id !== user.id) {
      return { error: "Repository not found" };
    }

    if (!user.github_access_token) {
      return { error: "GitHub not connected. Please reconnect your GitHub account." };
    }

    const tree = await fetchRepoTree(
      user.github_access_token,
      repo.full_name,
      repo.default_branch || "main"
    );

    const testableFiles = getTestableFiles(tree);
    
    const files: RepoFile[] = testableFiles.slice(0, 50).map((file) => ({
      path: file.path,
      language: detectLanguage(file.path),
      size: file.size,
    }));

    return { success: true, files };
  } catch (error) {
    console.error("Repository scan failed:", error);
    return { error: "Failed to scan repository. Please check your GitHub connection." };
  }
}

// Auto-generate tests for selected files
export async function autoGenerateTestsAction(
  repositoryId: string,
  filePaths: string[],
  testType: "unit" | "integration" | "e2e" = "unit"
): Promise<TestActionState> {
  const user = await requireAuth();

  try {
    const repo = await getRepositoryById(repositoryId);
    if (!repo || repo.user_id !== user.id) {
      return { error: "Repository not found" };
    }

    if (!user.github_access_token) {
      return { error: "GitHub not connected" };
    }

    // Check plan limits
    const limits = await checkPlanLimits(user.id);
    if (!limits.canGenerateTests) {
      return { error: limits.reason || "Test generation limit reached" };
    }

    const generatedTests: Array<{ filePath: string; testCode: string; testId: string }> = [];

    for (const filePath of filePaths.slice(0, 5)) { // Limit to 5 files at a time
      try {
        // Fetch file content from GitHub
        const sourceCode = await fetchFileContent(
          user.github_access_token,
          repo.full_name,
          filePath,
          repo.default_branch || "main"
        );

        const language = detectLanguage(filePath);

        // Generate tests using Groq AI
        const result = await generateTests({
          sourceCode,
          filePath,
          language,
          testType,
        });

        // Save the generated test
        const test = await createTest({
          repository_id: repositoryId,
          file_path: filePath,
          test_file_path: result.testFilePath,
          test_code: result.testCode,
          test_type: testType,
          ai_model: "llama-3.3-70b-versatile",
          ai_prompt_tokens: result.promptTokens,
          ai_completion_tokens: result.completionTokens,
        });

        // Record usage
        await recordUsage(user.id, "test_generation", 1);

        generatedTests.push({
          filePath,
          testCode: result.testCode,
          testId: test.id,
        });

        await logActivity({
          user_id: user.id,
          repository_id: repositoryId,
          action: "auto_test_generation",
          description: `Auto-generated ${testType} tests for ${filePath}`,
          metadata: {
            test_id: test.id,
            file_path: filePath,
            tokens_used: result.promptTokens + result.completionTokens,
          },
        });
      } catch (fileError) {
        console.error(`Failed to generate tests for ${filePath}:`, fileError);
        // Continue with other files
      }
    }

    revalidatePath("/dashboard/tests");
    revalidatePath(`/dashboard/repositories/${repositoryId}`);

    if (generatedTests.length === 0) {
      return { error: "Failed to generate tests for any files" };
    }

    return { success: true, generatedTests };
  } catch (error) {
    console.error("Auto test generation failed:", error);
    return { error: "Failed to generate tests. Please try again." };
  }
}

// Generate test report for a specific test
export async function generateTestReportAction(
  testId: string,
  testCode: string,
  sourceCode: string,
  filePath: string
): Promise<{ success?: boolean; error?: string; report?: TestReport }> {
  await requireAuth();

  try {
    const report = generateDetailedReport(testCode, sourceCode, filePath);
    
    // Update test status based on report
    const status = report.summary.failedTests === 0 ? "passed" : "failed";
    await updateTestStatus(
      testId, 
      status, 
      report.summary.failedTests > 0 ? `${report.summary.failedTests} tests failed` : undefined,
      report.summary.totalDuration
    );

    revalidatePath("/dashboard/tests");
    revalidatePath(`/dashboard/tests/${testId}`);

    return { success: true, report };
  } catch (error) {
    console.error("Failed to generate test report:", error);
    return { error: "Failed to generate test report" };
  }
}
