import { createSubmission, listSubmissions, pageSize } from '../services/submissions.js';

export async function postSubmission(_request, response) {
  const { submission, created } = await createSubmission(response.locals.submission);
  response.status(created ? 201 : 200).json(submission);
}

export async function getSubmissions(_request, response) {
  const { formId, page } = response.locals.listing;
  const submissions = await listSubmissions(formId, page);
  response.json({ submissions, page, page_size: pageSize });
}
