package com.yuwen.visionspace.manager.storage;

import com.yuwen.visionspace.exception.BusinessException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.zip.CRC32;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 内容校验：魔数嗅探 + 只读图像头像素预算。伪造扩展名与小体积声明超大尺寸必须在落桶前拒绝。
 */
class ImageContentValidatorTest {

    @TempDir
    Path tempDir;

    @Test
    void acceptsRealPng() throws IOException {
        File file = writeImage("png", 4, 3);
        assertEquals("png", ImageContentValidator.validate(file));
    }

    @Test
    void acceptsRealJpegAsCanonicalJpg() throws IOException {
        File file = writeImage("jpg", 4, 3);
        assertEquals("jpg", ImageContentValidator.validate(file));
        assertTrue(ImageContentValidator.sameFamily("jpg", "jpeg"));
    }

    @Test
    void rejectsNonImageBytes() throws IOException {
        Path path = tempDir.resolve("fake.png");
        Files.writeString(path, "<html><script>alert(1)</script></html>");
        assertThrows(BusinessException.class, () -> ImageContentValidator.validate(path.toFile()));
    }

    @Test
    void rejectsDeclaredOversizeFromHeaderAlone() throws IOException {
        // 只改 IHDR 声明尺寸并重算 CRC：文件本身仍是小体积，头声明 16000x16000
        File file = writeImage("png", 2, 2);
        byte[] bytes = Files.readAllBytes(file.toPath());
        writeInt32BE(bytes, 16, 16000);
        writeInt32BE(bytes, 20, 16000);
        CRC32 crc = new CRC32();
        crc.update(bytes, 12, 17);
        writeInt32BE(bytes, 29, (int) crc.getValue());
        Files.write(file.toPath(), bytes);

        BusinessException e = assertThrows(BusinessException.class,
                () -> ImageContentValidator.validate(file));
        assertEquals("图片尺寸过大", e.getMessage());
    }

    @Test
    void rejectsTruncatedImageHeader() throws IOException {
        Path path = tempDir.resolve("stub.png");
        Files.write(path, new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A});
        assertThrows(BusinessException.class, () -> ImageContentValidator.validate(path.toFile()));
    }

    private File writeImage(String format, int width, int height) throws IOException {
        Path path = tempDir.resolve("sample." + format);
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        if (!ImageIO.write(image, format, path.toFile())) {
            throw new IllegalStateException("no ImageIO writer for " + format);
        }
        return path.toFile();
    }

    private static void writeInt32BE(byte[] target, int offset, int value) {
        target[offset] = (byte) (value >>> 24);
        target[offset + 1] = (byte) (value >>> 16);
        target[offset + 2] = (byte) (value >>> 8);
        target[offset + 3] = (byte) value;
    }
}
