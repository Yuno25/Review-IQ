import { z } from "zod";

const text = z.string().trim().min(1);
const score = z.number().int().min(0).max(100);
const line = z.number().int().positive().max(2147483647).nullish();
const category = z.enum([
  "SECURITY", "PERFORMANCE", "MAINTAINABILITY", "BUG", "STYLE", "DOCUMENTATION", "TEST_COVERAGE",
]);
const baseIssue = z.object({
  title: text,
  description: text,
  category,
  filePath: text.nullish(),
});
const prIssue = baseIssue.extend({
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"]),
  suggestion: text.nullish(),
  codeSnippet: z.string().nullish(),
  lineStart: line,
  lineEnd: line,
}).refine(i => !i.lineStart || !i.lineEnd || i.lineStart <= i.lineEnd, "Invalid line range");

const pullRequest = z.object({
  summary: text,
  overallScore: score,
  issues: z.array(prIssue),
});

const assessment = z.object({ score, summary: text });
const repository = z.object({
  summary: text,
  overallScore: score,
  healthGrade: z.enum(["A", "B", "C", "D", "F"]),
  categories: z.object({
    security: assessment, performance: assessment, maintainability: assessment,
    testCoverage: assessment, documentation: assessment,
  }),
  criticalIssues: z.array(baseIssue.extend({
    severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]),
    suggestion: text,
  })),
  strengths: z.array(text),
  recommendations: z.array(text),
});

export const savedReport = repository.extend({
  stats: z.object({
    totalFiles: z.number().int().nonnegative(),
    totalLines: z.number().int().nonnegative(),
    languages: z.record(z.string(), z.number()),
  }),
});

function decode<T extends z.ZodTypeAny>(raw: string, schema: T): z.output<T> {
  const json = raw.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, "$1");
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    throw new Error("The AI engine returned incomplete or invalid JSON. Retry the review.");
  }
  const result = schema.safeParse(value);
  if (!result.success) {
    const field = result.error.issues[0]?.path.join(".") || "report";
    throw new Error(`The AI engine returned an invalid ${field}. Retry the review.`);
  }
  return result.data;
}

function checkFiles(issues: { filePath?: string | null }[], files: string[]) {
  const allowed = new Set(files);
  if (issues.some(i => i.filePath && !allowed.has(i.filePath))) {
    throw new Error("A finding referenced a file outside the analyzed sample. Retry the review.");
  }
}

export function parsePRReview(raw: string, files: string[]) {
  const result = decode(raw, pullRequest);
  checkFiles(result.issues, files);
  return result;
}

export function parseRepoReview(raw: string, files: string[]) {
  const result = decode(raw, repository);
  checkFiles(result.criticalIssues, files);
  return result;
}
