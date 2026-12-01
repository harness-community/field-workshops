package demo;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class HostInfoTest {
    @Test
    void versionDefaultsToDev() {
        String expected = System.getenv("APP_VERSION");
        assertEquals(expected == null || expected.isBlank() ? "dev" : expected, HostInfo.getVersion());
    }

    @Test
    void hostnameIsNeverBlank() {
        assertFalse(HostInfo.getHostname().isBlank());
    }
}
