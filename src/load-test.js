import { randomUUID } from 'node:crypto';
import { Submission } from './models/submission.js';
import { sequelize } from './db/sequelize.js';

const total = Number(process.argv[2] ?? 100);
const concurrency = Number(process.argv[3] ?? 5);
const baseUrl = `http://127.0.0.1:${process.env.PORT ?? 3000}`;

if (!Number.isSafeInteger(total) || total < 5 || total % 5 !== 0 ||
    !Number.isSafeInteger(concurrency) || concurrency < 1) {
  throw new Error('Use a positive request count divisible by 5 and a positive worker count.');
}

const unique = total * 4 / 5;
const duplicates = total / 5;
const formId = `load-${randomUUID()}`;
const results = { attempted: 0, created: 0, duplicatesHandled: 0, errors: 0 };

async function postSubmission(idempotencyKey) {
  results.attempted++;

  const response = await fetch(`${baseUrl}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      form_id: formId,
      idempotency_key: idempotencyKey,
      email: 'load-test@example.com',
      data: { source: 'load-test' },
    }),
    signal: AbortSignal.timeout(10_000),
  });

  return { status: response.status, body: await response.json() };
}

let nextIndex = 0;

function recordError(error) {
  results.errors++;
  if (results.errors <= 5) console.error(error.message);
}

async function worker() {
  while (nextIndex < unique) {
    const index = nextIndex++;
    const key = `${formId}-${index}`;
    let originalId;

    try {
      const { status, body } = await postSubmission(key);
      if (status !== 201 || body?.id == null || body.idempotency_key !== key) {
        throw new Error(`Create ${index} returned an unexpected response (${status})`);
      }
      originalId = body.id;
      results.created++;
    } catch (error) {
      recordError(error);
    }

    if (index < duplicates) {
      try {
        const { status, body } = await postSubmission(key);
        if (status !== 200 || originalId == null || body?.id !== originalId) {
          throw new Error(`Retry ${index} did not return the original row (${status})`);
        }
        results.duplicatesHandled++;
      } catch (error) {
        recordError(error);
      }
    }
  }
}

try {
  const startedAt = performance.now();

  await Promise.all(
    Array.from({ length: Math.min(concurrency, unique) }, () => worker()),
  );

  const elapsedSeconds = (performance.now() - startedAt) / 1000;
  const stored = await Submission.count({ where: { form_id: formId } });

  console.table({
    formId,
    concurrency,
    ...results,
    stored,
    elapsedSeconds: elapsedSeconds.toFixed(2),
    requestsPerSecond: (results.attempted / elapsedSeconds).toFixed(2),
  });

  if (results.attempted !== total || results.created !== unique ||
      results.duplicatesHandled !== duplicates || results.errors !== 0 ||
      stored !== unique) {
    process.exitCode = 1;
  }
} finally {
  await sequelize.close();
}