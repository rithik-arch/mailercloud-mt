import { sequelize } from './sequelize.js';
import { createSubmission } from '../services/submissions.js';

const submissions = [
  ['contact', 'seed-contact-1', 'alex@example.com', { message: 'Hello' }],
  ['contact', 'seed-contact-2', 'sam@example.com', { message: 'Please call me' }],
  ['newsletter', 'seed-newsletter-1', 'taylor@example.com', { source: 'homepage' }],
];

try {
  for (const [form_id, idempotency_key, email, data] of submissions) {
    await createSubmission({ form_id, idempotency_key, email, data });
  }
  console.log('Sample submissions are ready.');
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
