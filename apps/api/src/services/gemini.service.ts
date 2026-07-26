import { GoogleGenAI } from '@google/genai';
import { env } from '@/config/env.js';
import { AppError } from '@/middleware/errorHandler.js';
import { logger } from '@/utils/logger.js';
import type { IReviewFinding } from '@/models/PRReview.model.js';

let keyCursor = 0;

function isQuotaOrRateLimitError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes('429') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('quota') ||
    message.includes('rate limit')
  );
}

interface PRReviewAIResult {
  summary: string;
  overallRiskScore: number;
  findings: IReviewFinding[];
}

function extractJson<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '');
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new AppError('AI returned an unparseable response. Please try again.', 502);
  }
}

async function generateContent(prompt: string, systemInstruction: string): Promise<string> {
  const keys = env.gemini.apiKeys;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < keys.length; attempt++) {
    const keyIndex = (keyCursor + attempt) % keys.length;
    const apiKey = keys[keyIndex];
    const client = new GoogleGenAI({ apiKey });

    try {
      const response = await client.models.generateContent({
        model: env.gemini.model,
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.3,
        },
      });
      const text = response.text;
      if (!text) {
        throw new AppError('AI returned an empty response.', 502);
      }
      keyCursor = keyIndex;
      return text;
    } catch (error) {
      lastError = error;
      if (isQuotaOrRateLimitError(error)) {
        logger.warn(`Gemini key #${keyIndex + 1} hit quota/rate limit, trying next key`);
        continue;
      }
      if (error instanceof AppError) throw error;
      throw new AppError(`Gemini AI request failed: ${(error as Error).message}`, 502);
    }
  }

  throw new AppError(
    `All ${keys.length} Gemini API key(s) are over quota. Last error: ${lastError instanceof Error ? lastError.message : String(lastError)
    }`,
    502,
  );
}

export async function reviewPullRequest(
  prTitle: string,
  prDescription: string,
  diffFiles: Array<{ filename: string; patch: string | undefined; status: string }>,
): Promise<PRReviewAIResult> {
  const diffText = diffFiles
    .map((f) => `File: ${f.filename} (${f.status})\n${f.patch || '(no diff available)'}`)
    .join('\n\n---\n\n');

  const systemInstruction = `You are a senior software engineer performing a thorough code review.
Analyze the provided pull request diff for bugs, security vulnerabilities, performance issues,
code smells, and complexity concerns. Respond ONLY with valid JSON matching this exact shape,
no markdown fences, no prose outside the JSON:
{
  "summary": "string, 2-4 sentence overview of the PR and review",
  "overallRiskScore": number between 0 and 100 (0 = no risk, 100 = critical risk),
  "findings": [
    {
      "file": "string filename",
      "line": number or null,
      "severity": "critical" | "warning" | "suggestion" | "info",
      "category": "bug" | "security" | "performance" | "code-smell" | "style" | "complexity",
      "message": "string describing the issue",
      "suggestion": "string with a concrete fix, or null"
    }
  ]
}`;

  const prompt = `Pull Request Title: ${prTitle}
Description: ${prDescription || '(no description provided)'}

Diff:
${diffText}`;

  const raw = await generateContent(prompt, systemInstruction);
  return extractJson<PRReviewAIResult>(raw);
}

export async function generateReadme(
  repoName: string,
  description: string,
  languages: string[],
  fileTree: string[],
  packageJsonContent: string | null,
): Promise<string> {
  const systemInstruction = `You are a technical writer generating a professional, production-quality
README.md for a GitHub repository. Output raw Markdown only, no code fences wrapping the whole
document. Include sections: title/badges placeholder, description, features, tech stack,
installation, usage, project structure, contributing, and license.`;

  const prompt = `Repository name: ${repoName}
Description: ${description || '(none provided)'}
Primary languages: ${languages.join(', ') || 'unknown'}
File tree (partial):
${fileTree.slice(0, 100).join('\n')}

package.json (if present):
${packageJsonContent || '(not found)'}`;

  return generateContent(prompt, systemInstruction);
}

export async function generateIssue(
  repoName: string,
  userPrompt: string,
): Promise<{ title: string; body: string; labels: string[] }> {
  const systemInstruction = `You are a product engineer writing a clear, actionable GitHub issue.
Respond ONLY with valid JSON, no markdown fences:
{ "title": "string", "body": "string in Markdown with Problem, Proposed Solution, Acceptance Criteria sections", "labels": ["string"] }`;

  const prompt = `Repository: ${repoName}
Request: ${userPrompt}`;

  const raw = await generateContent(prompt, systemInstruction);
  return extractJson(raw);
}

export async function generateCommitMessage(diffSummary: string): Promise<string[]> {
  const systemInstruction = `You are a senior engineer writing Conventional Commits messages.
Given a diff summary, respond ONLY with a JSON array of 3 candidate commit message strings,
each following the format "type(scope): description". No markdown fences.`;

  const raw = await generateContent(diffSummary, systemInstruction);
  return extractJson<string[]>(raw);
}

export async function generateReleaseNotes(
  repoName: string,
  fromTag: string,
  toTag: string,
  commitMessages: string[],
): Promise<string> {
  const systemInstruction = `You are a release manager writing polished, user-facing release notes
in Markdown. Group changes into "Features", "Bug Fixes", "Performance", and "Other" sections.
Omit empty sections. Output raw Markdown only.`;

  const prompt = `Repository: ${repoName}
Comparing ${fromTag} -> ${toTag}

Commit messages:
${commitMessages.join('\n')}`;

  return generateContent(prompt, systemInstruction);
}

export async function analyzeRepositoryHealth(
  repoName: string,
  stats: {
    openIssues: number;
    openPRs: number;
    lastCommitDate: string;
    hasReadme: boolean;
    hasLicense: boolean;
    hasTests: boolean;
    hasCI: boolean;
    contributorCount: number;
  },
): Promise<{ score: number; reasoning: string; recommendations: string[] }> {
  const systemInstruction = `You are auditing repository health. Respond ONLY with valid JSON,
no markdown fences: { "score": number 0-100, "reasoning": "string", "recommendations": ["string"] }`;

  const prompt = `Repository: ${repoName}\nStats: ${JSON.stringify(stats, null, 2)}`;

  const raw = await generateContent(prompt, systemInstruction);
  return extractJson(raw);
}
