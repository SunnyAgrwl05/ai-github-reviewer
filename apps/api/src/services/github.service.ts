import { Octokit } from '@octokit/rest';
import { env } from '@/config/env.js';
import { AppError } from '@/middleware/errorHandler.js';

interface GitHubOAuthTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GitHubUserProfile {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
}

export async function exchangeCodeForToken(code: string): Promise<string> {
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: env.github.clientId,
      client_secret: env.github.clientSecret,
      code,
      redirect_uri: env.github.callbackUrl,
    }),
  });

  const data = (await response.json()) as GitHubOAuthTokenResponse;

  if (data.error || !data.access_token) {
    throw new AppError(
      `GitHub OAuth failed: ${data.error_description || 'unknown error'}`,
      400,
    );
  }

  return data.access_token;
}

export function createOctokitClient(accessToken: string): Octokit {
  return new Octokit({ auth: accessToken });
}

export async function fetchGitHubProfile(accessToken: string): Promise<GitHubUserProfile> {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.users.getAuthenticated();
  return {
    id: data.id,
    login: data.login,
    name: data.name,
    email: data.email,
    avatar_url: data.avatar_url,
  };
}

export async function listUserRepositories(accessToken: string, page = 1, perPage = 30) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.repos.listForAuthenticatedUser({
    sort: 'updated',
    per_page: perPage,
    page,
  });
  return data;
}

export async function getRepository(accessToken: string, owner: string, repo: string) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.repos.get({ owner, repo });
  return data;
}

export async function listPullRequests(
  accessToken: string,
  owner: string,
  repo: string,
  state: 'open' | 'closed' | 'all' = 'open',
) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.pulls.list({ owner, repo, state, per_page: 50 });
  return data;
}

export async function getPullRequestDiff(
  accessToken: string,
  owner: string,
  repo: string,
  pullNumber: number,
) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.pulls.listFiles({
    owner,
    repo,
    pull_number: pullNumber,
    per_page: 100,
  });
  return data;
}

export async function getPullRequestDetails(
  accessToken: string,
  owner: string,
  repo: string,
  pullNumber: number,
) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.pulls.get({ owner, repo, pull_number: pullNumber });
  return data;
}

export async function listIssues(
  accessToken: string,
  owner: string,
  repo: string,
  state: 'open' | 'closed' | 'all' = 'open',
) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.issues.listForRepo({ owner, repo, state, per_page: 50 });
  return data.filter((issue) => !issue.pull_request);
}

export async function listCommits(accessToken: string, owner: string, repo: string) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.repos.listCommits({ owner, repo, per_page: 50 });
  return data;
}

export async function createIssue(
  accessToken: string,
  owner: string,
  repo: string,
  title: string,
  body: string,
  labels: string[] = [],
) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.issues.create({ owner, repo, title, body, labels });
  return data;
}

export async function createPRReviewComment(
  accessToken: string,
  owner: string,
  repo: string,
  pullNumber: number,
  body: string,
) {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.issues.createComment({
    owner,
    repo,
    issue_number: pullNumber,
    body,
  });
  return data;
}
