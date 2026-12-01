package demo;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class IndexPageTest {
    @Test
    void fillsInVersionAndHostname() {
        String html = IndexPage.render();
        assertFalse(html.contains("{{VERSION}}"));
        assertFalse(html.contains("{{HOSTNAME}}"));
        assertTrue(html.contains(HostInfo.getVersion()));
        assertTrue(html.contains(HostInfo.getHostname()));
    }
}
