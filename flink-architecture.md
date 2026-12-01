# Flink Architecture

Part 3 adds a Flink job to keep a live submission count for each form and hour. Express receives requests, MySQL stores the submissions, and Flink continuously updates a separate table of hourly totals.

## Data flow

```mermaid
flowchart LR
    Client["Client"] -->|"POST /submissions"| API["Express API"]
    API -->|"Insert new submission"| Source["MySQL submissions"]
    Source -->|"Initial snapshot and binary log"| CDC["Flink MySQL CDC source"]
    CDC --> Aggregate["Group by form and UTC hour"]
    Aggregate -->|"Write latest total"| Sink["MySQL submission_hourly_counts"]
    Sink --> UI["View totals in phpMyAdmin"]
    CDC -. "Source position" .-> Checkpoint["Durable checkpoint storage"]
    Aggregate -. "Running counts" .-> Checkpoint
```

## What each step does

1. **Store the submission.** The API inserts one row per idempotency key. If the client retries with the same key, the API returns the existing row, so the retry contributes no extra submission.
2. **Read database changes.** MySQL change data capture (CDC) is the job’s **source**. It reads existing rows in an initial snapshot, then follows MySQL’s binary log, which records database changes. The initial snapshot includes records from the Part 2 load test. [MySQL CDC connector](https://nightlies.apache.org/flink/flink-cdc-docs-stable/docs/connectors/flink-sources/mysql-cdc/)
3. **Calculate the hourly total.** Flink rounds each submission’s `created_at` down to the start of its UTC hour and maintains a count for each `(form_id, hour_start)`. A submission from 10:45 UTC belongs to the 10:00 bucket even if Flink reads it after 11:00.
4. **Store the result.** The destination, called the **sink**, writes the full count to `submission_hourly_counts`. A primary key on `(form_id, hour_start)` lets the sink insert a new bucket or update the existing one as more submissions arrive. [Flink connector delivery guarantees](https://nightlies.apache.org/flink/flink-docs-master/docs/connectors/table/overview/)

## How the job recovers after a crash

A **checkpoint** saves the running counts and the source’s read position together. Suppose the last completed checkpoint saved a count of 10. The job processed two more submissions and wrote 12 before crashing. On recovery, Flink restores the count of 10 and replays the two changes from the saved position. The sink writes the full total back to the same row, so replay converges on 12. The visible total can briefly move backward while replay catches up. Recovery depends on the checkpoint surviving the failure and MySQL retaining the binary log needed for replay. [Flink fault tolerance](https://nightlies.apache.org/flink/flink-docs-stable/docs/learn-flink/fault_tolerance/)

## Implementation and demo order

1. Start the JobManager, which coordinates jobs, and the TaskManager, which runs them. Both services are defined in `compose.yaml`. Check the Flink dashboard on port `8081` by default.
2. Connect the MySQL CDC source. Use a fresh form ID and confirm a new API submission reaches Flink.
3. Add hourly grouping and the MySQL sink. Send two unique submissions for that form in the same hour, then retry one. Check that the total reaches 2 and stays there on the retry.
4. Enable durable checkpoints and confirm one completes. Stop the TaskManager, send another unique submission, then restart the worker. Confirm that the recovered total reaches 3 and matches MySQL.
