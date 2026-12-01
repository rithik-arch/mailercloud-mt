import { Router } from 'express';
import { postSubmission, getSubmissions } from '../controllers/submissions.js';
import { validateSubmission, validateListing } from '../middlewares/submissions.js';

export const submissionsRouter = Router();

submissionsRouter.post('/submissions', validateSubmission, postSubmission);
submissionsRouter.get('/forms/:form_id/submissions', validateListing, getSubmissions);
