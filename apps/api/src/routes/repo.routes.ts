import { Router } from 'express';
import { requireAuth } from '@/middleware/auth.middleware.js';
import {
  listRepositories,
  getRepositoryDetails,
  getRepositoryPullRequests,
  getRepositoryIssues,
  getRepositoryCommits,
} from '@/controllers/repo.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listRepositories);
router.get('/:owner/:repo', getRepositoryDetails);
router.get('/:owner/:repo/pulls', getRepositoryPullRequests);
router.get('/:owner/:repo/issues', getRepositoryIssues);
router.get('/:owner/:repo/commits', getRepositoryCommits);

export default router;
