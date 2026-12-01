import { sequelize } from './sequelize.js';
import { Submission } from '../models/submission.js';
import { SubmissionHourlyCount } from '../models/submission-hourly-count.js';

try {
  await Submission.sync();
  await SubmissionHourlyCount.sync();
  console.log('Submissions and hourly counts migration complete.');
} catch (error) {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
