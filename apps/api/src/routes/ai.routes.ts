import { Router } from 'express';
import { requireAuth } from '@/middleware/auth.middleware.js';
import {
  reviewPullRequestHandler,
  generateReadmeHandler,
  generateIssueHandler,
  generateCommitMessageHandler,
  generateReleaseNotesHandler,
} from '@/controllers/ai.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/review/:owner/:repo/:prNumber', reviewPullRequestHandler);
router.post('/readme', generateReadmeHandler);
router.post('/issue/:owner/:repo', generateIssueHandler);
router.post('/commit-message', generateCommitMessageHandler);
router.post('/release-notes/:owner/:repo', generateReleaseNotesHandler);

export default router;
