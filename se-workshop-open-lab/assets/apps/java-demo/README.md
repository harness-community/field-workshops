# Java Demo

A minimal Javalin HTTP service with health and version endpoints. Designed to be the "app" in a Harness CI/CD demo — simple enough to understand in 30 seconds, complete enough to demonstrate real pipeline behavior.

## What's included

- `src/main/java/demo/App.java` — Javalin application and routes
- `src/main/java/demo/IndexPage.java`, `HostInfo.java`, `RuntimeInfo.java`, `Uptime.java` — what the routes return, one class each
- `src/test/java/demo/` — a test class per source class, so Test Intelligence can map each test to the code it covers. `AppTest` calls the endpoints over HTTP
- `pom.xml` — JaCoCo writes the coverage report to `target/site/jacoco/jacoco.xml`
- `Dockerfile` — multi-stage build: Maven on `eclipse-temurin:25` builds the jar, `eclipse-temurin:25-jre-alpine` runs it
- `helm/demo-app/` — Helm chart for k8s deployment (a NodePort Service on 30081, so the lab's Java Demo tab can reach it)

## Usage

```bash
# Run locally
mvn compile exec:java -Dexec.mainClass="demo.App"
# or
mvn package && java -jar target/app.jar

# Run tests
mvn test

# Build container
docker build -t demo-app:latest .

# Deploy to local k8s
helm upgrade --install demo-app helm/demo-app --set image.repository=<your-image>
```

## Endpoints

| Path | Description |
|------|-------------|
| `/` | HTML index page |
| `/health` | JSON health check (used by k8s probes) |
| `/version` | JSON version + hostname |
| `/runtime` | JSON Java version, JVM, OS, and heap |

## Customization

- Set `APP_VERSION` env var to control reported version
- Set `PORT` env var to change listen port (default: 8080)
- Extend with your own endpoints in `src/main/java/demo/App.java`
