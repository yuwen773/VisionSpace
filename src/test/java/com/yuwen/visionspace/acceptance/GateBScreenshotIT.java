package com.yuwen.visionspace.acceptance;

import com.baomidou.mybatisplus.core.toolkit.IdWorker;
import com.yuwen.visionspace.service.PasswordHasher;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Gate B 登录后页面截图采集：在隔离验收环境中以种子管理员登录，
 * 逐页采集双主题 × 双视口截图到 target/gateb-screenshots/。
 * 仅作证据采集（断言文件生成），视觉签收由设计负责人对产物进行。
 */
@IsolatedSpringBootTest
class GateBScreenshotIT {

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private PasswordHasher passwords;

    @Test
    void capturesAuthenticatedPagesAcrossThemesAndViewports() throws Exception {
        assertTrue(Files.exists(Path.of("frontend/dist/index.html")),
                "Run frontend build-only before the browser gate");
        long owner = IdWorker.getId();
        long space = IdWorker.getId();
        long publicPicture = IdWorker.getId();
        long spacePicture = IdWorker.getId();
        String ownerAccount = "gateb_owner_" + owner;
        String hash = passwords.hash("acceptance-password");
        jdbc.update("INSERT INTO app_user (id, user_account, user_password, user_name, user_role) "
                        + "VALUES (?, ?, ?, 'GateB所有者', 'admin')",
                owner, ownerAccount, hash);
        jdbc.update("INSERT INTO space (id, space_name, user_id, space_type, total_size, total_count) "
                        + "VALUES (?, 'Gate B 团队空间', ?, 1, 1000000, 10)", space, owner);
        jdbc.update("INSERT INTO space_user (id, space_id, user_id, space_role) VALUES (?, ?, ?, 'admin')",
                IdWorker.getId(), space, owner);
        byte[] png = samplePng();
        String publicKey = "/gateb/" + publicPicture + ".png";
        String spaceKey = "/gateb/" + spacePicture + ".png";
        jdbc.update("INSERT INTO picture (id, user_id, space_id, name, introduction, url, pic_width, pic_height, "
                        + "pic_size, pic_color, review_status) VALUES (?, ?, NULL, 'Gate B 公开图', '公开图库示例简介', "
                        + "'https://acceptance.invalid/pub.png', 800, 450, ?, '#3366FF', 1)",
                publicPicture, owner, png.length);
        jdbc.update("INSERT INTO picture (id, user_id, space_id, name, introduction, url, pic_width, pic_height, "
                        + "pic_size, pic_color, review_status) VALUES (?, ?, ?, 'Gate B 空间图', '空间示例简介', "
                        + "'https://acceptance.invalid/space.png', 800, 450, ?, '#3366FF', 1)",
                spacePicture, owner, space, png.length);
        jdbc.update("INSERT INTO picture_file (id, owner_user_id, space_id, picture_id, purpose, kind, platform, "
                        + "object_key, url, file_size, status) VALUES (?, ?, NULL, ?, 'gallery', 'original', ?, ?, "
                        + "'https://acceptance.invalid/pub.png', ?, 1)",
                IdWorker.getId(), owner, publicPicture, RecordingStorageConfiguration.PLATFORM, publicKey, png.length);
        jdbc.update("INSERT INTO picture_file (id, owner_user_id, space_id, picture_id, purpose, kind, platform, "
                        + "object_key, url, file_size, status) VALUES (?, ?, ?, ?, 'gallery', 'original', ?, ?, "
                        + "'https://acceptance.invalid/space.png', ?, 1)",
                IdWorker.getId(), owner, space, spacePicture, RecordingStorageConfiguration.PLATFORM, spaceKey, png.length);
        RecordingStorageConfiguration.SEEDED_CONTENT.put(publicKey, png);
        RecordingStorageConfiguration.SEEDED_CONTENT.put(spaceKey, png);

        Path artifacts = Path.of("target/gateb-screenshots").toAbsolutePath();
        Files.createDirectories(artifacts);
        Path log = artifacts.resolve("capture.log");
        Process process = new ProcessBuilder("node", "frontend/e2e/gateb-screenshots.mjs",
                String.valueOf(port), ownerAccount, String.valueOf(space),
                String.valueOf(publicPicture), artifacts.toString())
                .redirectErrorStream(true).redirectOutput(log.toFile()).start();
        try {
            assertTrue(process.waitFor(300, TimeUnit.SECONDS), "Gate B capture timed out: " + log);
            assertEquals(0, process.exitValue(), Files.readString(log));
            long count;
            try (Stream<Path> files = Files.list(artifacts)) {
                count = files.filter(f -> f.getFileName().toString().endsWith(".png")).count();
            }
            assertEquals(28, count, "7 pages x 2 themes x 2 viewports");
        } finally {
            process.destroyForcibly();
            RecordingStorageConfiguration.SEEDED_CONTENT.remove(publicKey);
            RecordingStorageConfiguration.SEEDED_CONTENT.remove(spaceKey);
        }
    }

    private static byte[] samplePng() throws Exception {
        BufferedImage image = new BufferedImage(800, 450, BufferedImage.TYPE_INT_RGB);
        java.awt.Graphics2D g = image.createGraphics();
        g.setColor(new Color(70, 110, 200));
        g.fillRect(0, 0, 800, 450);
        g.setColor(new Color(240, 200, 90));
        g.fillOval(520, 60, 200, 200);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        if (!ImageIO.write(image, "png", out)) {
            throw new IllegalStateException("no png writer");
        }
        return out.toByteArray();
    }
}
