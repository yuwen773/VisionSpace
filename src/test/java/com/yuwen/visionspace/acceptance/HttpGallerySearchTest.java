package com.yuwen.visionspace.acceptance;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 公开图库子串搜索：1-2 字符短词（字符集合索引路径）、3 字符以上（pg_trgm 路径）
 * 与通配符输入都必须保持原 ILIKE 语义，且公开图库边界不变。
 */
@IsolatedSpringBootTest
class HttpGallerySearchTest {

    private static final String PASSWORD = "acceptance-password";
    private static final long FIRST_ID = 87_901L;
    private static final long LAST_ID = 87_910L;
    private static final long SPACE_ID = 87_999L;

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private JdbcTemplate jdbc;

    private long ownerId;

    @BeforeEach
    void fixture() throws Exception {
        jdbc.update("DELETE FROM picture WHERE id BETWEEN ? AND ?", FIRST_ID, LAST_ID);
        ownerId = register("search_owner_" + System.nanoTime());
        seed(87_901L, "骐骥遇光", "普通描述", 1, null);
        seed(87_902L, "普通作品", "画面里有骐骥奔跑", 1, null);
        seed(87_903L, "普通作品", "无关描述", 1, null);
        seed(87_904L, "骐风测试", "无关描述", 1, null);
        seed(87_905L, "骐骥测试", "普通描述", 1, null);
        seed(87_906L, "骐骥未审", "普通描述", 0, null);
        seed(87_907L, "骐骥空间", "普通描述", 1, SPACE_ID);
    }

    @Test
    void shortChineseTermMatchesNameAndIntroductionOnlyInPublicGallery() throws Exception {
        try (HttpClient client = client()) {
            var response = search(client, "骐骥");
            assertEquals(0, response.path("code").asInt(), response.toString());
            assertEquals(3, response.path("data").path("total").asInt(), response.toString());
            List<Long> ids = ids(response);
            assertEquals(3, ids.size(), response.toString());
            assertTrue(ids.contains(87_901L), "名称命中应返回: " + ids);
            assertTrue(ids.contains(87_902L), "简介命中应返回: " + ids);
            assertTrue(ids.contains(87_905L), "名称包含该词的图片也应返回: " + ids);
            assertFalse(ids.contains(87_903L), "不匹配的图片不应返回");
            assertFalse(ids.contains(87_906L), "未审核图片不应返回");
            assertFalse(ids.contains(87_907L), "空间图片不应返回");
        }
    }

    @Test
    void singleCharacterTermKeepsMatches() throws Exception {
        try (HttpClient client = client()) {
            var response = search(client, "骐");
            assertEquals(0, response.path("code").asInt(), response.toString());
            assertEquals(4, response.path("data").path("total").asInt(), response.toString());
            List<Long> ids = ids(response);
            assertTrue(ids.containsAll(List.of(87_901L, 87_902L, 87_904L, 87_905L)), ids.toString());
        }
    }

    @Test
    void threeCharacterTermUsesSameSemantics() throws Exception {
        try (HttpClient client = client()) {
            var response = search(client, "骐骥测");
            assertEquals(0, response.path("code").asInt(), response.toString());
            assertEquals(1, response.path("data").path("total").asInt(), response.toString());
            assertEquals(List.of(87_905L), ids(response));
        }
    }

    @Test
    void likeWildcardsKeepWildcardMeaning() throws Exception {
        try (HttpClient client = client()) {
            // "_" 是 LIKE 单字符通配符：不能按字面量匹配下划线
            var response = search(client, "骐_");
            assertEquals(0, response.path("code").asInt(), response.toString());
            List<Long> ids = ids(response);
            assertTrue(ids.containsAll(List.of(87_901L, 87_902L, 87_904L, 87_905L)),
                    "通配符搜索应保持原语义: " + ids);
        }
    }

    private void seed(long id, String name, String introduction, int reviewStatus, Long spaceId) {
        jdbc.update("""
                INSERT INTO picture (id, url, name, introduction, user_id, pic_size, space_id, review_status, is_delete)
                VALUES (?, ?, ?, ?, ?, 10, ?, ?, 0)
                """, id, "search-" + id, name, introduction, ownerId, spaceId, reviewStatus);
    }

    private JsonNode search(HttpClient client, String searchText) throws Exception {
        Map<String, Object> body = Map.of("current", 1, "pageSize", 10,
                "searchText", searchText, "userId", ownerId);
        var response = client.send(HttpRequest.newBuilder(uri("/picture/list/page/vo"))
                        .timeout(Duration.ofSeconds(10))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
        assertEquals(200, response.statusCode(), response.body());
        return json.readTree(response.body());
    }

    private List<Long> ids(JsonNode response) {
        List<Long> ids = new ArrayList<>();
        for (JsonNode record : response.path("data").path("records")) {
            ids.add(record.path("id").asLong());
        }
        return ids;
    }

    private long register(String account) throws Exception {
        try (HttpClient client = client()) {
            var response = client.send(HttpRequest.newBuilder(uri("/user/register"))
                            .timeout(Duration.ofSeconds(10))
                            .header("Content-Type", "application/json")
                            .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(
                                    Map.of("userAccount", account,
                                            "userPassword", PASSWORD,
                                            "checkPassword", PASSWORD))))
                            .build(),
                    HttpResponse.BodyHandlers.ofString());
            JsonNode body = json.readTree(response.body());
            assertEquals(0, body.path("code").asInt(), body.toString());
            return body.path("data").asLong();
        }
    }

    private HttpClient client() {
        return HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    }

    private URI uri(String path) {
        return URI.create("http://127.0.0.1:" + port + "/api" + path);
    }
}
