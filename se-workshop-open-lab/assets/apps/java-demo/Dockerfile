# Multi-stage, so a plain Build and Push step works with no Maven step in front of it.
# A pipeline that already ran `mvn package` still builds the jar again here; that's fine.
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app

ENV PORT=8080
EXPOSE 8080

COPY --from=build /src/target/app.jar app.jar

ENTRYPOINT ["java", "-jar", "app.jar"]
