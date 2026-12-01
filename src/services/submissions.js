import { UniqueConstraintError } from 'sequelize';
import { Submission } from '../models/submission.js';

export const pageSize = 10;

export async function createSubmission({ form_id, idempotency_key, email, data }) {
  try {
    const submission = await Submission.create({ form_id, idempotency_key, email, data });
    return { submission, created: true };
  } catch (error) {
    if (!(error instanceof UniqueConstraintError)) {
      throw error;
    }

    const submission = await Submission.findOne({ where: { idempotency_key } });
    if (!submission) {
      throw error;
    }
    return { submission, created: false };
  }
}

export function listSubmissions(formId, page) {
  return Submission.findAll({
    where: { form_id: formId },
    order: [['id', 'DESC']],
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
}
