export function handleError(error, _request, response, next) {
  if (response.headersSent) {
    return next(error);
  }
  if (error.type === 'entity.parse.failed') {
    return response.status(400).json({ error: 'Request body must be valid JSON' });
  }
  if (error.status >= 400 && error.status < 500) {
    return response.status(error.status).json({ error: 'Invalid request' });
  }

  console.error('Request failed:', error.code ?? error.message);
  response.status(500).json({ error: 'Internal server error' });
}
