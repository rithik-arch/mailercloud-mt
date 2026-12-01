import { sequelize } from './sequelize.js';
import { Submission } from '../models/submission.js';

try {
  await Submission.sync();
  console.log('Submissions migration complete.');
} catch (error) {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
