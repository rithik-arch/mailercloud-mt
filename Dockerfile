FROM flink:2.3.0-scala_2.12 AS flink

FROM node:24-bookworm-slim AS node
WORKDIR /workspace
RUN chown node:node /workspace
USER node
