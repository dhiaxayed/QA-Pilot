import { getCurrentUser } from "@/lib/auth";
import { getTestWithRepo } from "@/lib/tests";
import { notFound, redirect } from "next/navigation";
import TestDetailClient from "./test-detail-client";
import { fetchFileContent } from "@/lib/github";
import { getRepositoryById } from "@/lib/repositories";

export default async function TestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const test = await getTestWithRepo(id);
  if (!test) {
    notFound();
  }

  // Get the repository to fetch the original source code
  const repository = await getRepositoryById(test.repository_id);
  let sourceCode = "";
  
  if (repository?.github_token) {
    try {
      sourceCode = await fetchFileContent(
        repository.full_name,
        test.file_path,
        repository.github_token
      );
    } catch (e) {
      console.error("Failed to fetch source code:", e);
      sourceCode = "// Source code unavailable";
    }
  }

  const serializedTest = {
    ...test,
    created_at: test.created_at.toISOString(),
    updated_at: test.updated_at.toISOString(),
  };

  return <TestDetailClient test={serializedTest} sourceCode={sourceCode} />;
}
