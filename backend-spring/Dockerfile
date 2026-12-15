# Multi-stage Docker build for Ajnabi Spring Boot + Netty-SocketIO + Redis
FROM eclipse-temurin:17-jdk-alpine AS builder
WORKDIR /app
COPY . .
RUN chmod +x gradlew && ./gradlew bootJar -x test --no-daemon

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Install local Redis so the container is 100% self-contained with zero external Redis limits
RUN apk add --no-cache redis

COPY --from=builder /app/build/libs/ajnabi-backend-1.0.0.jar app.jar

# Hugging Face Spaces expects port 7860; other Docker hosts can override PORT
ENV PORT=7860
ENV ALLOWED_ORIGINS=*
EXPOSE 7860 3002

# Start local Redis (if REDIS_URL is not overridden) and launch Spring Boot with auto-scaled RAM
CMD sh -c 'if [ -z "$REDIS_URL" ]; then redis-server --daemonize yes --save ""; export REDIS_URL="redis://127.0.0.1:6379"; fi && exec java -XX:MaxRAMPercentage=75.0 -Xss256k -XX:+UseG1GC -jar app.jar'
