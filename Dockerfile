FROM flink:2.2.1-scala_2.12-java21 AS flink
RUN mkdir -p /opt/flink/checkpoints && chown flink:flink /opt/flink/checkpoints
COPY flink/lib/*.jar /opt/flink/lib/

FROM node:24-bookworm-slim AS node
WORKDIR /workspace
RUN chown node:node /workspace
USER node
