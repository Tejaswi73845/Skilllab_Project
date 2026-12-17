# Build the Angular frontend
FROM node:22-alpine AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Build the backend, embedding the frontend build as static assets
FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /build
COPY backend/pom.xml .
COPY backend/src ./src
COPY --from=frontend /build/dist/frontend/browser ./src/main/resources/static
RUN mvn -q -DskipTests package

# Runtime image
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend /build/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
