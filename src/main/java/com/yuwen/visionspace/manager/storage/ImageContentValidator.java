package com.yuwen.visionspace.manager.storage;

import com.yuwen.visionspace.exception.BusinessException;
import com.yuwen.visionspace.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.Iterator;

/**
 * 上传图片的内容校验：魔数嗅探真实类型 + 只读图像头取声明尺寸并执行像素预算。
 *
 * <p>只认扩展名时，任意字节（HTML、多形文件）带上 {@code .jpg} 后缀即可进桶，
 * 且小体积压缩包可声明远超内存的尺寸，在缩略图/预览的全尺寸解码时耗尽共享堆。
 * 本类在落存储前以实际字节判定：未知类型、声明尺寸不可读、像素数超限一律拒绝；
 * 通过时返回规范后缀（jpeg 统一 {@code jpg}），供调用方以真实类型重建对象名。
 * 取尺寸走 {@link ImageReader#getWidth(int)} 只读头，不解码像素矩阵。
 */
@Slf4j
public final class ImageContentValidator {

    /** 单图像素上限：25MP。覆盖手机照片量级，同时挡住小文件声明超大尺寸的解码放大。 */
    static final long MAX_PIXELS = 25_000_000L;

    private ImageContentValidator() {
    }

    /**
     * 校验文件内容并返回规范后缀（{@code jpg}/{@code png}/{@code webp}）。
     *
     * @throws BusinessException 内容不是可识别图片、声明尺寸不可读或像素超限时
     */
    public static String validate(File file) {
        String format = sniffFormat(file);
        if (format == null) {
            throw new BusinessException(ErrorCode.PARAMS_ERROR, "文件内容不是有效的图片");
        }
        long[] dimensions = readHeaderDimensions(file);
        if (dimensions == null) {
            throw new BusinessException(ErrorCode.PARAMS_ERROR, "文件内容不是有效的图片");
        }
        long pixels = dimensions[0] * dimensions[1];
        if (pixels > MAX_PIXELS) {
            throw new BusinessException(ErrorCode.PARAMS_ERROR, "图片尺寸过大");
        }
        return format;
    }

    /** 扩展名与嗅探类型是否同一家族（jpeg 与 jpg 等价）。 */
    public static boolean sameFamily(String canonicalFormat, String extension) {
        if (canonicalFormat == null || extension == null) {
            return false;
        }
        String ext = extension.toLowerCase();
        return canonicalFormat.equals(ext) || ("jpg".equals(canonicalFormat) && "jpeg".equals(ext));
    }

    /** 按魔数识别 JPEG/PNG/WebP，未知类型返回 null。不读全文件。 */
    static String sniffFormat(File file) {
        byte[] head = new byte[16];
        int read;
        try (FileInputStream in = new FileInputStream(file)) {
            read = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            log.warn("读取上传文件头失败", e);
            return null;
        }
        if (read >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (read >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 0x50 && head[2] == 0x4E && head[3] == 0x47
                && head[4] == 0x0D && head[5] == 0x0A && head[6] == 0x1A && head[7] == 0x0A) {
            return "png";
        }
        if (read >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return "webp";
        }
        return null;
    }

    /** 只读图像头取声明宽高，失败返回 null；不解码像素。 */
    static long[] readHeaderDimensions(File file) {
        try (ImageInputStream input = ImageIO.createImageInputStream(file)) {
            if (input == null) {
                return null;
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                return null;
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0) {
                    return null;
                }
                return new long[]{width, height};
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException e) {
            log.warn("读取图片声明尺寸失败", e);
            return null;
        }
    }
}
