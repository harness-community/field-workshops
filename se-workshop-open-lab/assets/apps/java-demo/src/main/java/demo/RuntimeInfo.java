package demo;

import java.util.LinkedHashMap;
import java.util.Map;

public class RuntimeInfo {
    public static Map<String, Object> snapshot() {
        Runtime rt = Runtime.getRuntime();
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("java_version", System.getProperty("java.version"));
        info.put("jvm", System.getProperty("java.vm.name") + " " + System.getProperty("java.vm.version"));
        info.put("vendor", System.getProperty("java.vendor"));
        info.put("os", System.getProperty("os.name") + " " + System.getProperty("os.arch"));
        info.put("processors", rt.availableProcessors());
        info.put("heap_used_mb", toMb(rt.totalMemory() - rt.freeMemory()));
        info.put("heap_max_mb", toMb(rt.maxMemory()));
        info.put("framework", "Javalin 7.2.3");
        return info;
    }

    private static long toMb(long bytes) {
        return bytes / (1024 * 1024);
    }
}
