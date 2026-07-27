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
  console.log('========== CALLBACK START ==========');
  console.log('Query:', req.query);
  console.log('Cookies:', req.cookies);

  try {
    const { code, state } = req.query as {
      code?: string;
      state?: string;
    };

    console.log('STEP 1');

    const savedState = req.cookies?.oauth_state as string | undefined;

    console.log('STEP 2');
    console.log('Saved State:', savedState);
    console.log('Received State:', state);

    if (!code || !state || !savedState || state !== savedState) {
      console.log('❌ STATE CHECK FAILED');
      throw new AppError('Invalid OAuth state', 400);
    }

    console.log('STEP 3 - State Verified');

    res.clearCookie('oauth_state', COOKIE_OPTIONS);

    const githubAccessToken = await exchangeCodeForToken(code);

    console.log('STEP 4 - Access Token Received');

    const profile = await fetchGitHubProfile(githubAccessToken);

    console.log('STEP 5 - Profile Fetched');
    console.log(profile);

    // 🔥 Temporary: stop here
    return res.status(200).json({
      success: true,
      message: 'GitHub OAuth Debug Success',
      profile,
    });

  } catch (error) {
    console.error('========== CALLBACK ERROR ==========');
    console.error(error);
    throw error;
  }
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



