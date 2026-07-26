import { Request, Response } from 'express';
import { asyncHandler } from '@/utils/asyncHandler.js';
import { AppError } from '@/middleware/errorHandler.js';
import { User } from '@/models/User.model.js';
import { Repository } from '@/models/Repository.model.js';
import {
  listUserRepositories,
  getRepository,
  listPullRequests,
  listIssues,
  listCommits,
} from '@/services/github.service.js';

async function getGithubTokenForUser(userId: string): Promise<string> {
  const user = await User.findById(userId).select('+githubAccessToken');
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user.githubAccessToken;
}

export const listRepositories = asyncHandler(async (req: Request, res: Response) => {
  const token = await getGithubTokenForUser(req.user!.sub);
  const page = Number(req.query.page) || 1;
  const repos = await listUserRepositories(token, page, 30);
  res.json({ success: true, data: repos });
});

export const getRepositoryDetails = asyncHandler(async (req: Request, res: Response) => {
  const { owner, repo } = req.params as { owner: string; repo: string };
  const token = await getGithubTokenForUser(req.user!.sub);
  const data = await getRepository(token, owner, repo);

  await Repository.findOneAndUpdate(
    { githubRepoId: data.id },
    {
      owner: req.user!.sub,
      githubRepoId: data.id,
      fullName: data.full_name,
      name: data.name,
      private: data.private,
      defaultBranch: data.default_branch,
      language: data.language,
      stars: data.stargazers_count,
      forks: data.forks_count,
      openIssuesCount: data.open_issues_count,
    },
    { upsert: true },
  );

  res.json({ success: true, data });
});

export const getRepositoryPullRequests = asyncHandler(async (req: Request, res: Response) => {
  const { owner, repo } = req.params as { owner: string; repo: string };
  const state = (req.query.state as 'open' | 'closed' | 'all') || 'open';
  const token = await getGithubTokenForUser(req.user!.sub);
  const data = await listPullRequests(token, owner, repo, state);
  res.json({ success: true, data });
});

export const getRepositoryIssues = asyncHandler(async (req: Request, res: Response) => {
  const { owner, repo } = req.params as { owner: string; repo: string };
  const state = (req.query.state as 'open' | 'closed' | 'all') || 'open';
  const token = await getGithubTokenForUser(req.user!.sub);
  const data = await listIssues(token, owner, repo, state);
  res.json({ success: true, data });
});

export const getRepositoryCommits = asyncHandler(async (req: Request, res: Response) => {
  const { owner, repo } = req.params as { owner: string; repo: string };
  const token = await getGithubTokenForUser(req.user!.sub);
  const data = await listCommits(token, owner, repo);
  res.json({ success: true, data });
});
