import assert from "node:assert/strict";
import test from "node:test";
import { parsePRReview, parseRepoReview } from "./review-output";

const files = ["src/profile.ts"];
const issue = {
  title: "Missing guard", description: "The lookup may return null.",
  severity: "HIGH", category: "BUG", filePath: files[0], lineStart: 4, lineEnd: 5,
};
const pr = { summary: "Adds a profile lookup.", overallScore: 75, issues: [issue] };
const assessment = { score: 80, summary: "Sample assessment" };
const repo = {
  summary: "Sample repository", overallScore: 80, healthGrade: "B",
  categories: {
    security: assessment, performance: assessment, maintainability: assessment,
    testCoverage: assessment, documentation: assessment,
  },
  criticalIssues: [{ ...issue, suggestion: "Handle a missing profile." }],
  strengths: [], recommendations: [],
};

test("accepts valid PR reports, including fenced JSON", () => {
  const raw = JSON.stringify(pr);
  assert.deepEqual(parsePRReview(raw, files), pr);
  assert.deepEqual(parsePRReview(["```json", raw, "```"].join("\n"), files), pr);
});

test("rejects invalid JSON, scores, issue types and reversed ranges", () => {
  assert.throws(() => parsePRReview("{", files), /invalid JSON/);
  for (const overallScore of [-1, 101, 5.5, "90"]) {
    assert.throws(() => parsePRReview(JSON.stringify({ ...pr, overallScore }), files), /overallScore/);
  }
  for (const changes of [{ severity: "urgent" }, { lineEnd: 2 }, { category: "other" }]) {
    const raw = JSON.stringify({ ...pr, issues: [{ ...issue, ...changes }] });
    assert.throws(() => parsePRReview(raw, files), /issues/);
  }
});

test("requires all repository assessments and known file paths", () => {
  assert.equal(parseRepoReview(JSON.stringify(repo), files).healthGrade, "B");
  assert.throws(() => parseRepoReview(JSON.stringify({ ...repo, categories: {} }), files), /categories/);
  assert.throws(() => parseRepoReview(JSON.stringify(repo), []), /outside/);
  assert.throws(() => parsePRReview(JSON.stringify(pr), ["other.ts"]), /outside/);
});
