package demo;

import java.net.InetAddress;

public class HostInfo {
    private static final String DEFAULT_VERSION = "dev";

    public static String getVersion() {
        String v = System.getenv("APP_VERSION");
        return (v != null && !v.isBlank()) ? v : DEFAULT_VERSION;
    }

    public static String getHostname() {
        try {
            return InetAddress.getLocalHost().getHostName();
        } catch (Exception e) {
            return "localhost";
        }
    }
}
