# Repository Guidelines

## Project Structure

- `Dockerfile` defines separate Flink and Node.js build targets. `compose.yaml` runs the Flink JobManager, TaskManager, and Node.js utility container.
- Application source, tests, and assets have yet to be added. The project scope includes a Go or PHP submissions API, a load test, and a Flink job that counts submissions by form and hour.
- `notes/machine.pdf` is the local assignment brief, and `dev.md` holds local setup commands. Both paths are Git-ignored.

## Build and Development Commands

Run these commands from the repository root with Docker and Docker Compose available.

| Command | Purpose |
| --- | --- |
| `docker compose config --quiet` | Validate the Compose configuration without starting containers or pulling images. |
| `docker compose up --build -d` | Build and start all services. The first build may pull base images. |
| `docker compose ps` | Check container status. |
| `docker compose exec node node --version` | Verify Node.js inside the utility container. |
| `docker compose down` | Stop and remove the Compose containers. |

Open the Flink dashboard at `http://localhost:8081` by default. Set `FLINK_UI_PORT` to use a different host port.

## Coding Style

Use two-space indentation in Compose YAML and lowercase, descriptive Docker build targets and service names. The repository has no configured formatter or linter. Keep Docker changes scoped to the service they support. If a build needs new source files, update `.dockerignore`, which currently allows only the Dockerfile into the build context.

## Testing

There is no automated test runner or coverage threshold yet. Validate Docker changes with `docker compose config --quiet` and check service status after startup when runtime testing is available. As application code lands, add tests for submission validation, idempotent retries, and 10-item pagination. Report stored records, duplicates, errors, and throughput for the 100,000-request load test. Verify that Flink can recover its counts after a restart.

## Commits and Pull Requests

The initial commit uses a short imperative subject, “Add initial Docker configuration and ignore files.” Follow that pattern. In pull requests, describe the change, include verification commands and results, and link a related issue when one exists.
