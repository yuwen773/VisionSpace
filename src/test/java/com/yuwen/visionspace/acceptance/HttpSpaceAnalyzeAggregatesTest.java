package com.yuwen.visionspace.acceptance;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * 空间分析的数据库内聚合口径：体积分桶边界、标签 JSON 展开与空值处理、
 * 公共图库/全空间使用量聚合都必须与既有接口语义一致。
 */
@IsolatedSpringBootTest
class HttpSpaceAnalyzeAggregatesTest {

    private static final String PASSWORD = "acceptance-password";
    private static final long SPACE_ID = 87_950L;
    private static final long FIRST_PICTURE = 87_951L;
    private static final long LAST_PICTURE = 87_960L;

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private JdbcTemplate jdbc;

    private long ownerId;

    @BeforeEach
    void fixture() throws Exception {
        jdbc.update("DELETE FROM picture WHERE id BETWEEN ? AND ?", FIRST_PICTURE, LAST_PICTURE);
        jdbc.update("DELETE FROM space WHERE id = ?", SPACE_ID);
        ownerId = register("analyze_owner_" + System.nanoTime());
        jdbc.update("""
                INSERT INTO space (id, space_name, user_id, space_level, space_type, max_size, max_count,
                                   total_size, total_count, is_delete)
                VALUES (?, 'analyze-space', ?, 0, 0, 1000, 100, 0, 0, 0)
                """, SPACE_ID, ownerId);
        seed(87_951L, "风景", 102_399L, "[\"骐骥\",\"测试\"]");
        seed(87_952L, "风景", 102_400L, "[\"骐骥\"]");
        seed(87_953L, "动漫", 511_999L, "[\"测试\"]");
        seed(87_954L, "动漫", 512_000L, null);
        seed(87_955L, "动漫", 1_048_575L, "");
        seed(87_956L, "动漫", 1_048_576L, "[]");
        seed(87_957L, "其他", null, "[\"骐骥\"]");
    }

    @Test
    void sizeBucketsMatchOriginalThresholdsAndSkipNullSizes() throws Exception {
        try (HttpClient client = client()) {
            login(client, ownerId);
            var response = post(client, "/space/analyze/size", Map.of("spaceId", SPACE_ID));
            assertEquals(0, response.path("code").asInt(), response.toString());
            Map<String, Long> counts = new LinkedHashMap<>();
            for (JsonNode item : response.path("data")) {
                counts.put(item.path("sizeRange").asText(), item.path("count").asLong());
            }
            Map<String, Long> expected = new LinkedHashMap<>();
            expected.put("<100KB", 1L);
            expected.put("100KB-500KB", 2L);
            expected.put("500KB-1MB", 2L);
            expected.put(">1MB", 1L);
            assertEquals(expected, counts);
        }
    }

    @Test
    void tagCountsExpandJsonArraysAndIgnoreBlankOrNullValues() throws Exception {
        try (HttpClient client = client()) {
            login(client, ownerId);
            var response = post(client, "/space/analyze/tag", Map.of("spaceId", SPACE_ID));
            assertEquals(0, response.path("code").asInt(), response.toString());
            Map<String, Long> counts = new LinkedHashMap<>();
            for (JsonNode item : response.path("data")) {
                counts.put(item.path("tag").asText(), item.path("count").asLong());
            }
            assertEquals(2, counts.size(), response.toString());
            assertEquals(3L, counts.get("骐骥"), response.toString());
            assertEquals(2L, counts.get("测试"), response.toString());
        }
    }

    @Test
    void categoryAggregateKeepsSumsAndCounts() throws Exception {
        try (HttpClient client = client()) {
            login(client, ownerId);
            var response = post(client, "/space/analyze/category", Map.of("spaceId", SPACE_ID));
            assertEquals(0, response.path("code").asInt(), response.toString());
            Map<String, Long> counts = new LinkedHashMap<>();
            Map<String, Long> sizes = new LinkedHashMap<>();
            for (JsonNode item : response.path("data")) {
                String category = item.path("category").isNull() ? "null" : item.path("category").asText();
                counts.put(category, item.path("count").asLong());
                sizes.put(category, item.path("totalSize").asLong());
            }
            assertEquals(2L, counts.get("风景"));
            assertEquals(204_799L, sizes.get("风景"));
            assertEquals(4L, counts.get("动漫"));
            assertEquals(511_999L + 512_000L + 1_048_575L + 1_048_576L, sizes.get("动漫"));
            assertEquals(1L, counts.get("其他"));
            assertEquals(0L, sizes.get("其他"));
        }
    }

    @Test
    void publicAndAllUsageAggregatesMatchDatabaseSums() throws Exception {
        jdbc.update("UPDATE app_user SET user_role = 'admin' WHERE id = ?", ownerId);
        Map<String, Object> publicExpected = jdbc.queryForMap("""
                SELECT COUNT(*) AS used_count, COALESCE(SUM(pic_size), 0) AS used_size
                FROM picture WHERE is_delete = 0 AND space_id IS NULL
                """);
        Map<String, Object> allExpected = jdbc.queryForMap("""
                SELECT COUNT(*) AS used_count, COALESCE(SUM(pic_size), 0) AS used_size
                FROM picture WHERE is_delete = 0
                """);
        try (HttpClient client = client()) {
            login(client, ownerId);
            assertUsage(client, Map.of("queryPublic", true), publicExpected);
            assertUsage(client, Map.of("queryAll", true), allExpected);
        }
    }

    private void assertUsage(HttpClient client, Map<String, Object> body,
                             Map<String, Object> expected) throws Exception {
        var response = post(client, "/space/analyze/usage", body);
        assertEquals(0, response.path("code").asInt(), response.toString());
        assertEquals(((Number) expected.get("used_count")).longValue(),
                response.path("data").path("usedCount").asLong(), response.toString());
        assertEquals(((Number) expected.get("used_size")).longValue(),
                response.path("data").path("usedSize").asLong(), response.toString());
    }

    private void seed(long id, String category, Long picSize, String tags) {
        jdbc.update("""
                INSERT INTO picture (id, url, name, category, tags, user_id, pic_size, space_id, review_status, is_delete)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0)
                """, id, "analyze-" + id, "analyze-" + id, category, tags, ownerId, picSize, SPACE_ID);
    }

    private long register(String account) throws Exception {
        try (HttpClient client = client()) {
            var response = postRaw(client, "/user/register", Map.of(
                    "userAccount", account, "userPassword", PASSWORD, "checkPassword", PASSWORD));
            assertEquals(0, response.path("code").asInt(), response.toString());
            return response.path("data").asLong();
        }
    }

    private void login(HttpClient client, long userId) throws Exception {
        String account = jdbc.queryForObject("SELECT user_account FROM app_user WHERE id = ?", String.class, userId);
        var response = postRaw(client, "/user/login",
                Map.of("userAccount", account, "userPassword", PASSWORD));
        assertEquals(0, response.path("code").asInt(), response.toString());
    }

    private JsonNode post(HttpClient client, String path, Map<String, Object> body) throws Exception {
        try {
            return postRaw(client, path, body);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private JsonNode postRaw(HttpClient client, String path, Map<String, Object> body) throws Exception {
        var builder = HttpRequest.newBuilder(uri(path))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/json");
        String csrf = CsrfToken.of(client);
        if (!csrf.isBlank()) {
            builder.header(CsrfToken.HEADER, csrf);
        }
        var response = client.send(builder
                        .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
        assertEquals(200, response.statusCode(), response.body());
        return json.readTree(response.body());
    }

    private HttpClient client() {
        return HttpClient.newBuilder()
                .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL))
                .connectTimeout(Duration.ofSeconds(5)).build();
    }

    private URI uri(String path) {
        return URI.create("http://127.0.0.1:" + port + "/api" + path);
    }
}
