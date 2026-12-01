SET 'execution.target' = 'remote';
SET 'rest.address' = 'jobmanager';
SET 'rest.port' = '8081';
SET 'parallelism.default' = '1';
SET 'table.local-time-zone' = 'UTC';
SET 'execution.checkpointing.interval' = '5s';
SET 'execution.checkpointing.mode' = 'EXACTLY_ONCE';
SET 'execution.checkpointing.storage' = 'filesystem';
SET 'execution.checkpointing.dir' = 'file:///opt/flink/checkpoints';
SET 'restart-strategy.type' = 'fixed-delay';
SET 'restart-strategy.fixed-delay.attempts' = '20';
SET 'restart-strategy.fixed-delay.delay' = '5s';

CREATE TABLE submissions_cdc (
  id DECIMAL(20, 0) NOT NULL,
  form_id STRING NOT NULL,
  created_at TIMESTAMP(3) NOT NULL,
  PRIMARY KEY (id) NOT ENFORCED
) WITH (
  'connector' = 'mysql-cdc',
  'hostname' = 'mysql',
  'port' = '3306',
  'username' = 'root',
  'password' = 'root',
  'database-name' = 'mailercloud',
  'table-name' = 'submissions',
  'server-id' = '5400-5404',
  'server-time-zone' = 'UTC',
  'scan.startup.mode' = 'initial'
);

SET 'pipeline.name' = 'submission-hourly-counts';
SET 'table.dml-sync' = 'false';

CREATE TABLE hourly_counts_sink (
  form_id STRING NOT NULL,
  hour_start TIMESTAMP(3) NOT NULL,
  submission_count BIGINT NOT NULL,
  PRIMARY KEY (form_id, hour_start) NOT ENFORCED
) WITH (
  'connector' = 'jdbc',
  'url' = 'jdbc:mysql://mysql:3306/mailercloud',
  'table-name' = 'submission_hourly_counts',
  'username' = 'root',
  'password' = 'root',
  'sink.buffer-flush.interval' = '1s'
);

INSERT INTO hourly_counts_sink
SELECT form_id, FLOOR(created_at TO HOUR), COUNT(*)
FROM submissions_cdc
GROUP BY form_id, FLOOR(created_at TO HOUR);