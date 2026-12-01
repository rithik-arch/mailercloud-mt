import express from 'express';
import { sequelize } from './db/sequelize.js';
import { handleError } from './middlewares/error.js';
import { submissionsRouter } from './routes/submissions.js';

const app = express();
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';

app.use(express.json());

app.get('/health', async (_request, response) => {
  try {
    await sequelize.authenticate();
    response.json({ status: 'ok', database: 'up' });
  } catch (error) {
    console.error('MySQL health check failed:', error.code ?? error.message);
    response.status(503).json({ status: 'unavailable', database: 'down' });
  }
});

app.use(submissionsRouter);
app.use(handleError);

app.listen(port, host, () => {
  console.log(`API listening at http://${host}:${port}`);
});
