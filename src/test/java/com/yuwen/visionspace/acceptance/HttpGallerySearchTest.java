package com.yuwen.visionspace.acceptance;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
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
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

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
    private static final long FIRST_ID = 87_920L;
    private static final long LAST_ID = 87_929L;
    private static final long SPACE_ID = 87_929L;

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private JdbcTemplate jdbc;

    private long ownerId;

    @BeforeEach
    void fixture() throws Exception {
        cleanup();
        ownerId = register("search_owner_" + System.nanoTime());
        seed(87_920L, "骐骥遇光", "普通描述", 1, null);
        seed(87_921L, "普通作品", "画面里有骐骥奔跑", 1, null);
        seed(87_922L, "普通作品", "无关描述", 1, null);
        seed(87_923L, "骐风测试", "无关描述", 1, null);
        seed(87_924L, "骐骥测试", "普通描述", 1, null);
        seed(87_925L, "骐骥未审", "普通描述", 0, null);
        seed(87_926L, "骐骥空间", "普通描述", 1, SPACE_ID);
        seed(87_927L, "Aurora Test", "case insensitive", 1, null);
        seed(87_928L, "骐骥隔离", "隔离中", 1, null);
        jdbc.update("""
                INSERT INTO resource_isolation (resource_type, resource_id, status, active_key, operator_id, reason)
                VALUES ('picture', ?, 1, ?, ?, 'search quarantine test')
                """, 87_928L, "search-test:" + 87_928L + ":" + System.nanoTime(), ownerId);
    }

    @AfterEach
    void cleanup() {
        jdbc.update("DELETE FROM resource_isolation WHERE resource_type = 'picture' AND resource_id BETWEEN ? AND ?",
                FIRST_ID, LAST_ID);
        jdbc.update("DELETE FROM picture WHERE id BETWEEN ? AND ?", FIRST_ID, LAST_ID);
    }

    @Test
    void shortChineseTermMatchesNameAndIntroductionOnlyInPublicGallery() throws Exception {
        try (HttpClient client = client()) {
            var response = search(client, "骐骥", 1, 10);
            assertEquals(0, response.path("code").asInt(), response.toString());
            assertEquals(3, response.path("data").path("total").asInt(), response.toString());
            List<Long> ids = ids(response);
            assertEquals(3, ids.size(), response.toString());
            assertTrue(ids.contains(87_920L), "名称命中应返回: " + ids);
            assertTrue(ids.contains(87_921L), "简介命中应返回: " + ids);
            assertTrue(ids.contains(87_924L), "名称包含该词的图片也应返回: " + ids);
            assertFalse(ids.contains(87_922L), "不匹配的图片不应返回");
            assertFalse(ids.contains(87_925L), "未审核图片不应返回");
            assertFalse(ids.contains(87_926L), "空间图片不应返回");
            assertFalse(ids.contains(87_928L), "隔离中的图片不应返回");
        }
    }

    @Test
    void singleCharacterTermKeepsMatches() throws Exception {
        try (HttpClient client = client()) {
            var response = search(client, "骐", 1, 10);
            assertEquals(0, response.path("code").asInt(), response.toString());
            assertEquals(4, response.path("data").path("total").asInt(), response.toString());
            List<Long> ids = ids(response);
            assertTrue(ids.containsAll(List.of(87_920L, 87_921L, 87_923L, 87_924L)), ids.toString());
            assertFalse(ids.contains(87_928L), "隔离中的图片不应返回");
        }
    }

    @Test
    void threeCharacterTermUsesSameSemantics() throws Exception {
        try (HttpClient client = client()) {
            var response = search(client, "骐骥测", 1, 10);
            assertEquals(0, response.path("code").asInt(), response.toString());
            assertEquals(1, response.path("data").path("total").asInt(), response.toString());
            assertEquals(List.of(87_924L), ids(response));
        }
    }

    @Test
    void likeWildcardsKeepWildcardMeaning() throws Exception {
        try (HttpClient client = client()) {
            // "_" 是 LIKE 单字符通配符：不能按字面量匹配下划线
            var underscore = search(client, "骐_", 1, 10);
            assertEquals(0, underscore.path("code").asInt(), underscore.toString());
            List<Long> underscoreIds = ids(underscore);
            assertTrue(underscoreIds.containsAll(List.of(87_920L, 87_921L, 87_923L, 87_924L)),
                    "下划线通配符搜索应保持原语义: " + underscoreIds);
            assertFalse(underscoreIds.contains(87_928L), "隔离中的图片不应返回");

            // "%" 是任意长度通配符
            var percent = search(client, "骐%", 1, 10);
            assertEquals(0, percent.path("code").asInt(), percent.toString());
            assertTrue(ids(percent).containsAll(List.of(87_920L, 87_921L, 87_923L, 87_924L)),
                    "百分号通配符搜索应保持原语义: " + ids(percent));
        }
    }

    @Test
    void paginationBoundsAndEmptyResultMatchPagingSemantics() throws Exception {
        try (HttpClient client = client()) {
            var page1 = search(client, "骐", 1, 2);
            var page2 = search(client, "骐", 2, 2);
            var page3 = search(client, "骐", 3, 2);
            var overflow = search(client, "骐", 100, 2);
            for (var page : List.of(page1, page2, page3, overflow)) {
                assertEquals(0, page.path("code").asInt(), page.toString());
                assertEquals(4, page.path("data").path("total").asInt(), page.toString());
            }
            assertEquals(2, ids(page1).size());
            assertEquals(2, ids(page2).size());
            assertEquals(0, ids(page3).size());
            assertEquals(0, ids(overflow).size());
            Set<Long> all = new HashSet<>(ids(page1));
            all.addAll(ids(page2));
            assertEquals(Set.of(87_920L, 87_921L, 87_923L, 87_924L), all, "翻页不应重复或遗漏");

            var empty = search(client, "麒麟", 1, 10);
            assertEquals(0, empty.path("code").asInt(), empty.toString());
            assertEquals(0, empty.path("data").path("total").asInt(), empty.toString());
            assertEquals(0, ids(empty).size());
        }
    }

    @Test
    void latinSearchStaysCaseInsensitive() throws Exception {
        try (HttpClient client = client()) {
            var response = search(client, "AURORA", 1, 10);
            assertEquals(0, response.path("code").asInt(), response.toString());
            assertEquals(1, response.path("data").path("total").asInt(), response.toString());
            assertEquals(List.of(87_927L), ids(response));
        }
    }

    @Test
    void quarantinedMatchIsExcludedFromSearchAndTotal() throws Exception {
        try (HttpClient client = client()) {
            var response = search(client, "隔离", 1, 10);
            assertEquals(0, response.path("code").asInt(), response.toString());
            assertEquals(0, response.path("data").path("total").asInt(), response.toString());
            assertEquals(0, ids(response).size());
        }
    }

    private void seed(long id, String name, String introduction, int reviewStatus, Long spaceId) {
        jdbc.update("""
                INSERT INTO picture (id, url, name, introduction, user_id, pic_size, space_id, review_status, is_delete)
                VALUES (?, ?, ?, ?, ?, 10, ?, ?, 0)
                """, id, "search-" + id, name, introduction, ownerId, spaceId, reviewStatus);
    }

    private JsonNode search(HttpClient client, String searchText, int current, int pageSize) throws Exception {
        Map<String, Object> body = Map.of("current", current, "pageSize", pageSize,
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
