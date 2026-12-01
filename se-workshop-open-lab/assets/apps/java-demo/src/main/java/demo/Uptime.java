package demo;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

public class Uptime {
    private static final Instant startTime = Instant.now();
    private static final double NANOS_PER_SECOND = 1_000_000_000.0;

    public static String format() {
        return format(Duration.between(startTime, Instant.now()));
    }

    public static String format(Duration d) {
        long seconds = d.getSeconds();
        long nanos = d.getNano();
        double totalSeconds = seconds + nanos / NANOS_PER_SECOND;
        if (seconds < 60) {
            return String.format(Locale.US, "%.6fs", totalSeconds);
        }
        long minutes = seconds / 60;
        double secondsPart = (seconds % 60) + nanos / NANOS_PER_SECOND;
        if (minutes < 60) {
            return String.format(Locale.US, "%dm%.3fs", minutes, secondsPart);
        }
        long hours = minutes / 60;
        minutes = minutes % 60;
        return String.format(Locale.US, "%dh%dm%.3fs", hours, minutes, secondsPart);
    }
}
