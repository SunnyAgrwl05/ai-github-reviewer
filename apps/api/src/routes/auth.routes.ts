import { Router } from 'express';
import {
  githubLoginRedirect,
  githubCallback,
  refreshAccessToken,
  logout,
  getCurrentUser,
} from '@/controllers/auth.controller.js';
import { requireAuth } from '@/middleware/auth.middleware.js';

const router = Router();

// Temporarily disable auth rate limiter for GitHub OAuth testing
router.get('/github', githubLoginRedirect);
router.get('/github/callback', githubCallback);

router.post('/refresh', refreshAccessToken);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getCurrentUser);

export default router;