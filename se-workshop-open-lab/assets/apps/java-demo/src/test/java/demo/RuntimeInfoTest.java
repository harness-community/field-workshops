package demo;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RuntimeInfoTest {
    @Test
    void reportsEveryField() {
        Map<String, Object> info = RuntimeInfo.snapshot();
        assertEquals(List.of("java_version", "jvm", "vendor", "os", "processors",
                "heap_used_mb", "heap_max_mb", "framework"),
            List.copyOf(info.keySet()));
    }

    @Test
    void reportsHeapWithinMax() {
        Map<String, Object> info = RuntimeInfo.snapshot();
        assertTrue((long) info.get("heap_used_mb") <= (long) info.get("heap_max_mb"));
        assertTrue((int) info.get("processors") > 0);
    }
}
