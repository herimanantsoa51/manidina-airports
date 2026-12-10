FROM node:22-bookworm-slim AS frontend
WORKDIR /build/frontend
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN pnpm install --no-frozen-lockfile
COPY frontend ./
RUN pnpm build

FROM maven:3.9.9-eclipse-temurin-17 AS backend
WORKDIR /build
COPY airport-api/pom.xml ./
RUN mvn -q -DskipTests dependency:go-offline
COPY airport-api/src ./src
RUN mvn -q -DskipTests package dependency:copy-dependencies -DoutputDirectory=target/dependency

FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
COPY --from=backend /build/target/classes ./classes
COPY --from=backend /build/target/dependency ./dependency
COPY --from=frontend /build/frontend/dist ./public
ENV STATIC_DIR=/app/public
EXPOSE 7070
CMD ["java", "-cp", "classes:dependency/*", "com.airport.App"]
