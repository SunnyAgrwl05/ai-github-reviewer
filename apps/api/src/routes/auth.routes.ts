import { Router } from 'express';
import {
  githubLoginRedirect,
  githubCallback,
  refreshAccessToken,
  logout,
  getCurrentUser,
} from '@/controllers/auth.controller.js';
import { requireAuth } from '@/middleware/auth.middleware.js';
import { authRateLimiter } from '@/middleware/security.middleware.js';

const router = Router();

router.get('/github', authRateLimiter, githubLoginRedirect);
router.get('/github/callback', authRateLimiter, githubCallback);
router.post('/refresh', refreshAccessToken);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getCurrentUser);

export default router;
