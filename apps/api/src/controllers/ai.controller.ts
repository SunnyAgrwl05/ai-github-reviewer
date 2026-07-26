import { Request, Response } from 'express';
import { asyncHandler } from '@/utils/asyncHandler.js';
import { AppError } from '@/middleware/errorHandler.js';
import { User } from '@/models/User.model.js';
import { Repository } from '@/models/Repository.model.js';
import { PRReview } from '@/models/PRReview.model.js';
import {
  getPullRequestDetails,
  getPullRequestDiff,
  createIssue,
  listCommits,
} from '@/services/github.service.js';
import {
  reviewPullRequest,
  generateReadme,
  generateIssue,
  generateCommitMessage,
  generateReleaseNotes,
} from '@/services/gemini.service.js';

async function getGithubTokenForUser(userId: string): Promise<string> {
  const user = await User.findById(userId).select('+githubAccessToken');
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user.githubAccessToken;
}

export const reviewPullRequestHandler = asyncHandler(async (req: Request, res: Response) => {
  const { owner, repo, prNumber } = req.params as {
    owner: string;
    repo: string;
    prNumber: string;
  };
  const token = await getGithubTokenForUser(req.user!.sub);
  const pullNumber = Number(prNumber);

  const [prDetails, prFiles] = await Promise.all([
    getPullRequestDetails(token, owner, repo, pullNumber),
    getPullRequestDiff(token, owner, repo, pullNumber),
  ]);

  const aiResult = await reviewPullRequest(
    prDetails.title,
    prDetails.body || '',
    prFiles.map((f) => ({ filename: f.filename, patch: f.patch, status: f.status })),
  );

  const repository = await Repository.findOneAndUpdate(
    { githubRepoId: prDetails.base.repo.id },
    {
      owner: req.user!.sub,
      githubRepoId: prDetails.base.repo.id,
      fullName: prDetails.base.repo.full_name,
      name: prDetails.base.repo.name,
    },
    { upsert: true, new: true },
  );

  const review = await PRReview.create({
    repository: repository._id,
    requestedBy: req.user!.sub,
    prNumber: pullNumber,
    prTitle: prDetails.title,
    prUrl: prDetails.html_url,
    summary: aiResult.summary,
    findings: aiResult.findings,
    overallRiskScore: aiResult.overallRiskScore,
    aiModel: 'gemini-2.5-pro',
  });

  res.json({ success: true, data: review });
});

export const generateReadmeHandler = asyncHandler(async (req: Request, res: Response) => {
  const { repoName, description, languages, fileTree, packageJsonContent } = req.body as {
    repoName: string;
    description?: string;
    languages?: string[];
    fileTree?: string[];
    packageJsonContent?: string | null;
  };

  if (!repoName) {
    throw new AppError('repoName is required', 400);
  }

  const readme = await generateReadme(
    repoName,
    description || '',
    languages || [],
    fileTree || [],
    packageJsonContent || null,
  );

  res.json({ success: true, data: { markdown: readme } });
});

export const generateIssueHandler = asyncHandler(async (req: Request, res: Response) => {
  const { owner, repo } = req.params as { owner: string; repo: string };
  const { prompt, createOnGithub } = req.body as { prompt: string; createOnGithub?: boolean };

  if (!prompt) {
    throw new AppError('prompt is required', 400);
  }

  const generated = await generateIssue(`${owner}/${repo}`, prompt);

  if (createOnGithub) {
    const token = await getGithubTokenForUser(req.user!.sub);
    const created = await createIssue(
      token,
      owner,
      repo,
      generated.title,
      generated.body,
      generated.labels,
    );
    res.json({ success: true, data: { ...generated, githubIssueUrl: created.html_url } });
    return;
  }

  res.json({ success: true, data: generated });
});

export const generateCommitMessageHandler = asyncHandler(async (req: Request, res: Response) => {
  const { diffSummary } = req.body as { diffSummary: string };
  if (!diffSummary) {
    throw new AppError('diffSummary is required', 400);
  }
  const suggestions = await generateCommitMessage(diffSummary);
  res.json({ success: true, data: suggestions });
});

export const generateReleaseNotesHandler = asyncHandler(async (req: Request, res: Response) => {
  const { owner, repo } = req.params as { owner: string; repo: string };
  const { fromTag, toTag } = req.body as { fromTag: string; toTag: string };

  if (!fromTag || !toTag) {
    throw new AppError('fromTag and toTag are required', 400);
  }

  const token = await getGithubTokenForUser(req.user!.sub);
  const commits = await listCommits(token, owner, repo);
  const messages = commits.map((c) => c.commit.message.split('\n')[0]);

  const notes = await generateReleaseNotes(`${owner}/${repo}`, fromTag, toTag, messages);
  res.json({ success: true, data: { markdown: notes } });
});
