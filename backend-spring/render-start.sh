#!/usr/bin/env bash
# render-start.sh — launches the Spring Boot JAR tuned for 1,000+ concurrent WebSockets on 512MB RAM

set -e

if [ -d ".jdk" ]; then
    export JAVA_HOME="$(pwd)/.jdk"
    export PATH="$JAVA_HOME/bin:$PATH"
fi

JAR=$(ls build/libs/*.jar | grep -v "plain" | head -n 1)

echo "🚀 Starting Ajnabi Spring Boot Backend: $JAR"
exec java -Xms128m -Xmx384m -Xss256k -XX:+UseG1GC -XX:MaxGCPauseMillis=100 -jar "$JAR"
