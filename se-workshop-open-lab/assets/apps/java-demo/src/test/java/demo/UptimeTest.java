package demo;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UptimeTest {
    @Test
    void formatsSeconds() {
        assertEquals("42.500000s", Uptime.format(Duration.ofMillis(42_500)));
    }

    @Test
    void formatsMinutes() {
        assertEquals("3m7.250s", Uptime.format(Duration.ofMillis(187_250)));
    }

    @Test
    void formatsHours() {
        assertEquals("2h5m0.000s", Uptime.format(Duration.ofMinutes(125)));
    }

    @Test
    void formatsUptimeSinceStart() {
        assertTrue(Uptime.format().endsWith("s"));
    }
}
