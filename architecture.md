# System Architecture

The Express API stores form submissions in MySQL and lists them by form. A separate Flink job reads the stored submissions and keeps a running count for each form and UTC hour.

## Data flow

```mermaid
flowchart LR
    Client["Client or load test"] -->|"POST submission or GET list"| API["Express API"]
    API -->|"Sequelize inserts and queries"| Submissions["MySQL submissions"]
    Submissions -->|"Initial snapshot, then binary log changes"| Flink["Flink counts by form and UTC hour"]
    Flink -->|"JDBC upserts"| Counts["MySQL submission_hourly_counts"]
    Flink -.->|"Source position and running counts"| Checkpoints["Checkpoint volume"]
    Counts --> phpMyAdmin
```

## API and database

1. **Create a submission.** `POST /submissions` accepts `form_id`, `idempotency_key`, `email`, and a JSON object named `data`. The route runs Joi validation before calling the controller. Invalid requests receive HTTP 400. The controller delegates the insert to the service, which uses Sequelize to write to MySQL.
2. **Handle retries.** MySQL enforces a global unique constraint on `idempotency_key`, so concurrent requests with the same key can create only one row. The successful insert returns HTTP 201. On a duplicate-key error, the service looks up the original row and returns it with HTTP 200. The insert is a single atomic InnoDB statement and uses autocommit.
3. **List submissions.** `GET /forms/:form_id/submissions?page=1` returns up to 10 rows for the requested form, ordered by descending ID. The page defaults to 1. The `(form_id, id)` index supports the filter and ordering.

The [database migration](src/db/migrate.js) creates both tables. `submissions` stores the original payload and creation timestamp. `submission_hourly_counts` stores one row per `(form_id, hour_start)`, with the total in `submission_count`.

## Flink aggregation and recovery

The [Flink SQL job](flink/sql/hourly-counts.sql) uses MySQL change data capture (CDC) to read existing rows at startup and then follow changes in MySQL's binary log. It rounds each row's `created_at` down to the start of its UTC hour. For example, a submission created at 10:45 UTC contributes to the 10:00 UTC bucket for its form.

The JDBC sink writes the full count to MySQL using the bucket's composite primary key. As more submissions arrive, Flink updates that same row. This runs asynchronously, so an API success can appear before its count updates.

Flink is configured to checkpoint its source position and running counts every five seconds to the shared checkpoint volume. After a recoverable failure, it can restore a completed checkpoint and replay later changes while MySQL still retains the relevant binary logs. Upserting full totals lets replay converge on the correct count.

## Local services and verification

| Component | How it runs |
| --- | --- |
| Express API | `npm run dev` on the host, at `127.0.0.1:3000` by default |
| MySQL | Compose service, reached at `127.0.0.1:3307` from the host and `mysql:3306` from Flink |
| Flink | Compose JobManager coordinates the job and the TaskManager runs it. The dashboard defaults to `http://localhost:8081`. |
| phpMyAdmin | Compose service at `http://localhost:8082` for inspecting both tables |

Run `npm run db:migrate` with MySQL up before starting the API or submitting the Flink SQL job. Use [app.http](app.http) to exercise the API manually. The load test sends concurrent creates and retries, then checks the stored row count in MySQL. For details, see the [load test architecture](load-test-architecture.md) and [Flink architecture](flink-architecture.md).
