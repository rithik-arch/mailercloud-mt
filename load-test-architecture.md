# Load Test Architecture

The load test exercises `POST /submissions` under concurrent traffic. It measures throughput and verifies that a repeated submission returns the original row without adding a duplicate to MySQL.

## Run the test

Start the Express API and MySQL, then run these commands from the repository root.

```bash
npm run load:test -- 100 5
npm run load:test -- 100000 20
```

The first command checks the setup with 100 requests and up to 5 in flight. The second sends 100,000 requests with up to 20 in flight. The npm script loads `.env`, and the runner uses `PORT` or defaults to `3000`. The request count must be a positive multiple of 5 so the script can split it into 80% creates and 20% retries.

## Request flow

```mermaid
flowchart TD
    A[Read arguments and generate a form ID] --> B[Start async workers]
    B --> C[Worker claims the next submission index]
    C --> D[POST with a unique idempotency key]
    D --> E[Expect HTTP 201 and save the row ID]
    E --> F{Index selected for retry?}
    F -->|Yes| G[POST again with the same key]
    G --> H[Expect HTTP 200 and the original row ID]
    F -->|No| I[Continue until all indexes are processed]
    H --> I
    I --> J[Wait for all workers, then count matching rows in MySQL]
    J --> K[Print results and close the database connection]
```

1. **Identify the run.** [The runner](src/load-test.js) creates a random `formId`. Every request in the run shares it, and each new submission gets a key formed from the form ID and its index.
2. **Distribute the work.** Each worker claims an index from the shared `nextIndex` counter before awaiting the POST. Workers can overlap their requests, but each worker sends one request at a time. Each request has a 10-second timeout.
3. **Verify responses.** A create must return HTTP 201, a row ID, and the expected idempotency key. For the first 20% of the **total request count** worth of indexes, the worker immediately repeats the POST after the create attempt. A valid retry returns HTTP 200 and the same row ID. The script counts errors and prints the first five.
4. **Verify storage.** Once `Promise.all` resolves, Sequelize counts rows for this run's `form_id`. Any mismatch in the expected totals or any request error sets exit code 1. The test rows remain in MySQL, where you can find them by the printed form ID.

## Recorded full run

| Metric | Result |
| --- | ---: |
| POST attempts | 100,000 |
| New submissions created | 80,000 |
| Retries that returned the original row | 20,000 |
| Rows stored in MySQL | 80,000 |
| Errors | 0 |
| Elapsed time | 35.14 s |
| Average throughput | 2,846.05 requests/s |

Throughput is POST attempts divided by worker elapsed time. The timer stops before the final database count.
