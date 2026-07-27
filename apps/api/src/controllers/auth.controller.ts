import { Request, Response } from 'express';
import crypto from 'node:crypto';
import { env } from '@/config/env.js';
import { asyncHandler } from '@/utils/asyncHandler.js';
import { AppError } from '@/middleware/errorHandler.js';
import { exchangeCodeForToken, fetchGitHubProfile } from '@/services/github.service.js';
import { User } from '@/models/User.model.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from '@/services/token.service.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export const githubLoginRedirect = asyncHandler(async (_req: Request, res: Response) => {
  console.log('========== GitHub OAuth Debug ==========');
  console.log('NODE_ENV:', env.nodeEnv);
  console.log('CLIENT_URL:', env.clientUrl);
  console.log('CLIENT_ID:', env.github.clientId);
  console.log('CALLBACK_URL:', env.github.callbackUrl);

  if (!env.github.clientId) {
    throw new Error('GITHUB_CLIENT_ID is missing');
  }

  if (!env.github.callbackUrl) {
    throw new Error('GITHUB_CALLBACK_URL is missing');
  }

  const state = crypto.randomBytes(16).toString('hex');

  res.cookie('oauth_state', state, {
    ...COOKIE_OPTIONS,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: env.github.clientId,
    redirect_uri: env.github.callbackUrl,
    scope: 'repo read:user user:email read:org',
    state,
  });

  const authUrl = `https://github.com/login/oauth/authorize?${params.toString()}`;

  console.log('Redirecting to:', authUrl);

  return res.redirect(authUrl);
});

export const githubCallback = asyncHandler(async (req: Request, res: Response) => {
  const { code, state } = req.query as { code?: string; state?: string };
  const savedState = req.cookies?.oauth_state as string | undefined;

  if (!code || !state || !savedState || state !== savedState) {
    throw new AppError('Invalid OAuth state. Please try logging in again.', 400);
  }

  res.clearCookie('oauth_state', COOKIE_OPTIONS);

  const githubAccessToken = await exchangeCodeForToken(code);
  const profile = await fetchGitHubProfile(githubAccessToken);

  const user = await User.findOneAndUpdate(
    { githubId: profile.id },
    {
      githubId: profile.id,
      username: profile.login,
      displayName: profile.name || profile.login,
      email: profile.email,
      avatarUrl: profile.avatar_url,
      githubAccessToken,
      lastLoginAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const accessToken = signAccessToken({
    sub: user._id.toString(),
    username: user.username,
    role: user.role,
  });
  const tokenVersion = crypto.randomUUID();
  const refreshToken = signRefreshToken({ sub: user._id.toString(), tokenVersion });

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie('accessToken', accessToken, { ...COOKIE_OPTIONS, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.redirect(`${env.clientUrl}/dashboard`);
});

export const refreshAccessToken = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.refreshToken as string | undefined;
  if (!refreshToken) {
    throw new AppError('No refresh token provided', 401);
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw new AppError('Refresh token has been revoked', 401);
  }

  const newAccessToken = signAccessToken({
    sub: user._id.toString(),
    username: user.username,
    role: user.role,
  });

  res.cookie('accessToken', newAccessToken, { ...COOKIE_OPTIONS, maxAge: 15 * 60 * 1000 });
  res.json({ success: true, message: 'Token refreshed' });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user?.sub) {
    await User.findByIdAndUpdate(req.user.sub, { refreshTokenHash: null });
  }
  res.clearCookie('accessToken', COOKIE_OPTIONS);
  res.clearCookie('refreshToken', COOKIE_OPTIONS);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user?.sub);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  res.json({
    success: true,
    data: {
      id: user._id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      role: user.role,
    },
  });
});
