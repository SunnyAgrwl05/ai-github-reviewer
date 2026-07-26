export interface AuthenticatedUser {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  avatarUrl: string;
  role: 'user' | 'admin';
}

export interface GitHubPullRequest {
  id: number;
  number: number;
  title: string;
  state: 'open' | 'closed';
  html_url: string;
  body: string | null;
  created_at: string;
  updated_at: string;
  user: {
    login: string;
    avatar_url: string;
  };
}

export type ReviewSeverity = 'critical' | 'warning' | 'suggestion' | 'info';

export interface ReviewFinding {
  file: string;
  line: number | null;
  severity: ReviewSeverity;
  category: 'bug' | 'security' | 'performance' | 'code-smell' | 'style' | 'complexity';
  message: string;
  suggestion: string | null;
}

export interface PRReview {
  _id: string;
  prNumber: number;
  prTitle: string;
  prUrl: string;
  summary: string;
  findings: ReviewFinding[];
  overallRiskScore: number;
  aiModel: string;
  createdAt: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  updated_at: string;
  html_url: string;
  owner: {
    login: string;
    avatar_url: string;
  };
}
