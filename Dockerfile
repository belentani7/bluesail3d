FROM eclipse-temurin:21-jdk-alpine AS java-build
WORKDIR /app
COPY backend/src/main/java/com/bluesail/api/Main.java ./src/com/bluesail/api/Main.java
RUN mkdir -p classes && javac --release 21 -d classes src/com/bluesail/api/Main.java

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=java-build /app/classes ./classes
EXPOSE 3000
ENTRYPOINT ["sh", "-c", "JAVA_PORT=\"${PORT:-3000}\" exec java -cp /app/classes com.bluesail.api.Main"]
