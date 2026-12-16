# Multi-stage Docker build for Ajnabi Spring Boot + Netty-SocketIO + Redis + Caddy
FROM eclipse-temurin:17-jdk-alpine AS builder
WORKDIR /app
COPY . .
RUN chmod +x gradlew && ./gradlew bootJar -x test --no-daemon

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Install local Redis (no external Redis limits) and Caddy (single-port routing for Render/Docker hosts)
RUN apk add --no-cache redis caddy

COPY --from=builder /app/build/libs/ajnabi-backend-1.0.0.jar app.jar

# Render/Docker hosts set PORT; default to 7860
ENV PORT=7860
ENV ALLOWED_ORIGINS=*
EXPOSE 7860

# Start Redis, Caddy (on external $PORT -> 3001 Socket.IO + 3002 REST), and Spring Boot
CMD sh -c '\
  EXT_PORT="${PORT:-7860}"; \
  if [ -z "$REDIS_URL" ]; then redis-server --daemonize yes --save ""; export REDIS_URL="redis://127.0.0.1:6379"; fi; \
  printf ":%s {\n  handle /api/* {\n    reverse_proxy 127.0.0.1:3002\n  }\n  handle /socket.io/* {\n    reverse_proxy 127.0.0.1:3001\n  }\n  handle {\n    reverse_proxy 127.0.0.1:3002\n  }\n}\n" "$EXT_PORT" > /tmp/Caddyfile; \
  caddy start --config /tmp/Caddyfile --adapter caddyfile; \
  export PORT=3001; \
  exec java -Xms128m -Xmx320m -Xss256k -XX:+UseG1GC -XX:MaxGCPauseMillis=100 -jar app.jar'
