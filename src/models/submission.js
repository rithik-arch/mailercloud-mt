import { DataTypes } from 'sequelize';
import { sequelize } from '../db/sequelize.js';

export const Submission = sequelize.define('Submission', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  form_id: { type: DataTypes.STRING(191), allowNull: false },
  idempotency_key: { type: DataTypes.STRING(191), allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false },
  data: { type: DataTypes.JSON, allowNull: false },
  created_at: { type: DataTypes.DATE(3), allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: 'submissions',
  timestamps: false,
  engine: 'InnoDB',
  charset: 'utf8mb4',
  collate: 'utf8mb4_0900_bin',
  indexes: [
    { name: 'uq_submissions_idempotency_key', unique: true, fields: ['idempotency_key'] },
    { name: 'idx_submissions_form_id_id', fields: ['form_id', 'id'] },
  ],
});
