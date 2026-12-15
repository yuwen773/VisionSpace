package com.yuwen.visionspace.acceptance;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;

/**
 * 验收上传夹具：真实 PNG 字节。
 *
 * <p>上传链路按内容魔数与像素预算校验，纯文本字节冒充的图片会在入桶前被拒；
 * 各测试的下载断言比较的是存储替身的固定返回字节（{@code RecordingStorageConfiguration}），
 * 与这里发送的字节无关，替换夹具不改断言语义。
 */
final class AcceptanceImages {

    /** 真实小 PNG（4x3），供各测试的 multipart 上传共用。 */
    static final byte[] PNG_BYTES = createPng();

    private AcceptanceImages() {
    }

    private static byte[] createPng() {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            BufferedImage image = new BufferedImage(4, 3, BufferedImage.TYPE_INT_RGB);
            if (!ImageIO.write(image, "png", out)) {
                throw new IllegalStateException("no PNG ImageIO writer");
            }
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    /** 不少于 {@code minSize} 字节的 PNG：合法 PNG 后尾部填充，图像头与解码不受影响。 */
    static byte[] pngBytesAtLeast(int minSize) {
        if (PNG_BYTES.length >= minSize) {
            return PNG_BYTES;
        }
        return Arrays.copyOf(PNG_BYTES, minSize);
    }
}
