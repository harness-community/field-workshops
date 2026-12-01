package demo;

import io.javalin.Javalin;
import io.javalin.http.staticfiles.Location;

import java.util.Map;

public class App {
    public static Javalin createApp() {
        return Javalin.create(config -> {
            if (App.class.getResource("/static") != null) {
                config.staticFiles.add(staticFiles -> {
                    staticFiles.hostedPath = "/static";
                    staticFiles.directory = "/static";
                    staticFiles.location = Location.CLASSPATH;
                });
            }
            // Javalin 7 declares routes in the config, not on the Javalin instance
            config.routes
                .get("/", ctx -> {
                    ctx.contentType("text/html");
                    ctx.result(IndexPage.render());
                })
                .get("/health", ctx -> ctx.json(Map.of(
                    "status", "healthy",
                    "uptime", Uptime.format()
                )))
                .get("/version", ctx -> ctx.json(Map.of(
                    "version", HostInfo.getVersion(),
                    "hostname", HostInfo.getHostname()
                )))
                .get("/runtime", ctx -> ctx.json(RuntimeInfo.snapshot()));
        });
    }

    public static void main(String[] args) {
        int port = getPort();
        createApp().start(port);
    }

    public static int getPort() {
        String portEnv = System.getenv("PORT");
        if (portEnv != null && !portEnv.isBlank()) {
            try {
                return Integer.parseInt(portEnv);
            } catch (NumberFormatException ignored) {
            }
        }
        return 8080;
    }
}
