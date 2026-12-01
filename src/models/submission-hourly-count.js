import { DataTypes } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export const SubmissionHourlyCount = sequelize.define('SubmissionHourlyCount', {
  form_id: { type: DataTypes.STRING(191), allowNull: false, primaryKey: true },
  hour_start: { type: DataTypes.DATE(3), allowNull: false, primaryKey: true },
  submission_count: { type: DataTypes.BIGINT, allowNull: false },
}, {
  tableName: 'submission_hourly_counts',
  timestamps: false,
  engine: 'InnoDB',
  charset: 'utf8mb4',
  collate: 'utf8mb4_0900_bin',
});
