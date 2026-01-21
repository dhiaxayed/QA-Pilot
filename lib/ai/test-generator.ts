import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Debug: Log if API key is set
console.log("GROQ_API_KEY configured:", !!process.env.GROQ_API_KEY);

export interface GenerateTestOptions {
  sourceCode: string;
  filePath: string;
  language: string;
  testType: "unit" | "integration" | "e2e";
  framework?: string;
  existingTests?: string;
  coverageGaps?: string[];
}

export interface GeneratedTestResult {
  testCode: string;
  testFilePath: string;
  description: string;
  promptTokens: number;
  completionTokens: number;
}

const LANGUAGE_FRAMEWORKS: Record<string, { test: string; assertion: string }> = {
  typescript: { test: "Jest/Vitest", assertion: "expect" },
  javascript: { test: "Jest/Vitest", assertion: "expect" },
  python: { test: "pytest", assertion: "assert" },
  go: { test: "testing", assertion: "t.Error" },
  rust: { test: "cargo test", assertion: "assert!" },
  java: { test: "JUnit", assertion: "assertEquals" },
  csharp: { test: "xUnit", assertion: "Assert" },
};

function getTestFilePath(filePath: string, language: string): string {
  const ext = filePath.split(".").pop() || "";
  const baseName = filePath.replace(`.${ext}`, "");

  switch (language.toLowerCase()) {
    case "typescript":
    case "javascript":
      return `${baseName}.test.${ext}`;
    case "python":
      return `test_${filePath.split("/").pop()}`;
    case "go":
      return `${baseName}_test.go`;
    case "java":
      return `${baseName}Test.java`;
    default:
      return `${baseName}.test.${ext}`;
  }
}

export async function generateTests(
  options: GenerateTestOptions
): Promise<GeneratedTestResult> {
  const { sourceCode, filePath, language, testType, framework, existingTests, coverageGaps } =
    options;

  const langFramework = LANGUAGE_FRAMEWORKS[language.toLowerCase()] || {
    test: "appropriate testing framework",
    assertion: "assertions",
  };

  const systemPrompt = `You are an expert software testing engineer. Your task is to generate comprehensive, high-quality ${testType} tests for the provided code.

Guidelines:
- Write tests using ${framework || langFramework.test}
- Include edge cases, error handling, and boundary conditions
- Use descriptive test names that explain what is being tested
- Follow testing best practices for ${language}
- Ensure tests are deterministic and don't rely on external state
- Add comments explaining complex test scenarios
- Use mocks/stubs where appropriate for ${testType} tests
${coverageGaps?.length ? `- Focus on covering these gaps: ${coverageGaps.join(", ")}` : ""}
${existingTests ? "- Avoid duplicating existing tests" : ""}

Output ONLY the test code, no explanations or markdown.`;

  const userPrompt = `Generate ${testType} tests for the following ${language} code:

File: ${filePath}

\`\`\`${language}
${sourceCode}
\`\`\`

${existingTests ? `\nExisting tests to avoid duplicating:\n\`\`\`\n${existingTests}\n\`\`\`` : ""}

Generate comprehensive tests covering all functions, methods, and edge cases.`;

  console.log("Calling Groq API for file:", filePath);
  console.log("Source code length:", sourceCode.length);

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.2,
    max_tokens: 4096,
  });

  console.log("Groq API response received, tokens used:", completion.usage?.total_tokens);

  const testCode = completion.choices[0]?.message?.content || "";
  const cleanedCode = testCode
    .replace(/^```[\w]*\n?/, "")
    .replace(/\n?```$/, "")
    .trim();

  return {
    testCode: cleanedCode,
    testFilePath: getTestFilePath(filePath, language),
    description: `Generated ${testType} tests for ${filePath}`,
    promptTokens: completion.usage?.prompt_tokens || 0,
    completionTokens: completion.usage?.completion_tokens || 0,
  };
}

export async function analyzeCodeForTestability(
  sourceCode: string,
  language: string
): Promise<{
  complexity: "low" | "medium" | "high";
  suggestions: string[];
  estimatedTests: number;
}> {
  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: `You are a code analysis expert. Analyze the provided code and return a JSON object with:
- complexity: "low", "medium", or "high"
- suggestions: array of strings with testability improvement suggestions
- estimatedTests: number of tests recommended

Return ONLY valid JSON, no markdown or explanations.`,
      },
      {
        role: "user",
        content: `Analyze this ${language} code for testability:\n\n${sourceCode}`,
      },
    ],
    temperature: 0,
    max_tokens: 1024,
  });

  try {
    const content = completion.choices[0]?.message?.content || "{}";
    const cleaned = content.replace(/^```json\n?/, "").replace(/\n?```$/, "");
    return JSON.parse(cleaned);
  } catch {
    return {
      complexity: "medium",
      suggestions: ["Consider breaking down large functions", "Add dependency injection for better testability"],
      estimatedTests: 5,
    };
  }
}

export async function suggestTestCases(
  sourceCode: string,
  language: string
): Promise<string[]> {
  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: `You are a testing expert. List specific test cases that should be written for the provided code. Return a JSON array of strings, each describing a test case. Return ONLY the JSON array, no markdown.`,
      },
      {
        role: "user",
        content: `Suggest test cases for this ${language} code:\n\n${sourceCode}`,
      },
    ],
    temperature: 0.3,
    max_tokens: 1024,
  });

  try {
    const content = completion.choices[0]?.message?.content || "[]";
    const cleaned = content.replace(/^```json\n?/, "").replace(/\n?```$/, "");
    return JSON.parse(cleaned);
  } catch {
    return [
      "Test basic functionality with valid inputs",
      "Test edge cases with boundary values",
      "Test error handling with invalid inputs",
    ];
  }
}
