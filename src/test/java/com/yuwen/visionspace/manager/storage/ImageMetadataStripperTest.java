package com.yuwen.visionspace.manager.storage;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.zip.CRC32;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 元数据剥离：JPEG APP1 Exif 段、PNG eXIf chunk 必须被删除，像素数据保持可读。
 */
class ImageMetadataStripperTest {

    private static final byte[] SECRET = "GPS-SECRET".getBytes(StandardCharsets.US_ASCII);

    @Test
    void stripsJpegExifApp1Segment() throws IOException {
        byte[] jpeg = writeImage("jpg");
        // SOI 后插入 APP1 Exif 段（长度含自身 2 字节）
        byte[] payload = concat("Exif\0\0".getBytes(StandardCharsets.US_ASCII), SECRET);
        byte[] segment = new byte[4 + payload.length];
        segment[0] = (byte) 0xFF;
        segment[1] = (byte) 0xE1;
        int len = payload.length + 2;
        segment[2] = (byte) (len >>> 8);
        segment[3] = (byte) len;
        System.arraycopy(payload, 0, segment, 4, payload.length);
        byte[] withExif = concat(Arrays.copyOf(jpeg, 2), segment, Arrays.copyOfRange(jpeg, 2, jpeg.length));

        byte[] stripped = ImageMetadataStripper.stripByFormat(withExif);

        assertNotNull(stripped);
        assertFalse(contains(stripped, SECRET), "Exif payload must be gone");
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(stripped));
        assertNotNull(image);
        assertEquals(4, image.getWidth());
        assertEquals(3, image.getHeight());
    }

    @Test
    void stripsPngExifChunk() throws IOException {
        byte[] png = writeImage("png");
        // IEND 前插入 eXIf chunk（长度 + 类型 + 数据 + CRC）
        byte[] chunk = new byte[12 + SECRET.length];
        writeInt32BE(chunk, 0, SECRET.length);
        chunk[4] = 'e'; chunk[5] = 'X'; chunk[6] = 'I'; chunk[7] = 'f';
        System.arraycopy(SECRET, 0, chunk, 8, SECRET.length);
        CRC32 crc = new CRC32();
        crc.update(chunk, 4, 4 + SECRET.length);
        writeInt32BE(chunk, 8 + SECRET.length, (int) crc.getValue());
        int iendStart = png.length - 12;
        byte[] withExif = concat(Arrays.copyOf(png, iendStart), chunk,
                Arrays.copyOfRange(png, iendStart, png.length));

        byte[] stripped = ImageMetadataStripper.stripByFormat(withExif);

        assertNotNull(stripped);
        assertFalse(contains(stripped, SECRET), "eXIf payload must be gone");
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(stripped));
        assertNotNull(image);
        assertEquals(4, image.getWidth());
    }

    @Test
    void leavesImagesWithoutMetadataUntouchedInEffect() throws IOException {
        byte[] jpeg = writeImage("jpg");
        byte[] stripped = ImageMetadataStripper.stripByFormat(jpeg);
        assertNotNull(stripped);
        assertTrue(Arrays.equals(jpeg, stripped), "no Exif segment: bytes unchanged");
    }

    private static byte[] writeImage(String format) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        BufferedImage image = new BufferedImage(4, 3, BufferedImage.TYPE_INT_RGB);
        if (!ImageIO.write(image, format, out)) {
            throw new IllegalStateException("no ImageIO writer for " + format);
        }
        return out.toByteArray();
    }

    private static byte[] concat(byte[]... parts) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (byte[] part : parts) {
            out.writeBytes(part);
        }
        return out.toByteArray();
    }

    private static boolean contains(byte[] haystack, byte[] needle) {
        outer:
        for (int i = 0; i + needle.length <= haystack.length; i++) {
            for (int j = 0; j < needle.length; j++) {
                if (haystack[i + j] != needle[j]) {
                    continue outer;
                }
            }
            return true;
        }
        return false;
    }

    private static void writeInt32BE(byte[] target, int offset, int value) {
        target[offset] = (byte) (value >>> 24);
        target[offset + 1] = (byte) (value >>> 16);
        target[offset + 2] = (byte) (value >>> 8);
        target[offset + 3] = (byte) value;
    }
}
