package com.yuwen.visionspace.manager.storage;

import lombok.extern.slf4j.Slf4j;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;

/**
 * 上传图片的定位元数据剥离。
 *
 * <p>手机照片的 EXIF 含 GPS、设备型号与拍摄时间。原图字节直存对象存储并对公开图库
 * 分发时，任何匿名下载者都能提取位置信息。剥离按容器结构删除元数据段而非重编码：
 * JPEG 删除以 {@code Exif\0\0} 开头的 APP1 段，PNG 删除 {@code eXIf} chunk，
 * WebP 删除 {@code EXIF} chunk；其余字节（含像素数据）原样保留，无二次压缩损失。
 * 结构解析失败时保持文件原样（校验已保证是合法图片头），不阻断上传主流程。
 */
@Slf4j
public final class ImageMetadataStripper {

    private ImageMetadataStripper() {
    }

    /** 就地剥离文件内的定位元数据段；无法解析时原样保留。 */
    public static void strip(File file) {
        try {
            byte[] original = Files.readAllBytes(file.toPath());
            byte[] stripped = stripByFormat(original);
            if (stripped != null && stripped.length != original.length) {
                Files.write(file.toPath(), stripped);
                log.info("已剥离图片元数据: originalBytes={}, strippedBytes={}", original.length, stripped.length);
            }
        } catch (IOException | RuntimeException e) {
            log.warn("剥离图片元数据失败，保持原文件", e);
        }
    }

    static byte[] stripByFormat(byte[] data) {
        if (data.length >= 3 && (data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8 && (data[2] & 0xFF) == 0xFF) {
            return stripJpeg(data);
        }
        if (data.length >= 8 && isPngSignature(data)) {
            return stripPng(data);
        }
        if (data.length >= 12 && data[0] == 'R' && data[1] == 'I' && data[2] == 'F' && data[3] == 'F'
                && data[8] == 'W' && data[9] == 'E' && data[10] == 'B' && data[11] == 'P') {
            return stripWebP(data);
        }
        return null;
    }

    /** JPEG：遍历 SOI 后的标记段，丢弃 Exif APP1 段（FFE1 且负载以 Exif\0\0 开头），SOS 后数据原样跟随。 */
    private static byte[] stripJpeg(byte[] data) {
        ByteArrayOutputStream out = new ByteArrayOutputStream(data.length);
        out.write(data, 0, 2);
        int pos = 2;
        while (pos + 1 < data.length) {
            if ((data[pos] & 0xFF) != 0xFF) {
                return null;
            }
            int marker = data[pos + 1] & 0xFF;
            if (marker == 0xDA || marker == 0xD9) {
                // SOS / EOI：其后为扫描数据，原样追加剩余字节
                out.write(data, pos, data.length - pos);
                return out.toByteArray();
            }
            if (pos + 3 >= data.length) {
                return null;
            }
            int segmentLength = ((data[pos + 2] & 0xFF) << 8) | (data[pos + 3] & 0xFF);
            if (segmentLength < 2 || pos + 2 + segmentLength > data.length) {
                return null;
            }
            boolean exifApp1 = marker == 0xE1 && segmentLength >= 8
                    && data[pos + 4] == 'E' && data[pos + 5] == 'x' && data[pos + 6] == 'i' && data[pos + 7] == 'f'
                    && data[pos + 8] == 0 && data[pos + 9] == 0;
            if (!exifApp1) {
                out.write(data, pos, 2 + segmentLength);
            }
            pos += 2 + segmentLength;
        }
        return out.toByteArray();
    }

    /** PNG：遍历 chunk，丢弃 eXIf chunk，其余原样拼接（长度与 CRC 不变，删除整 chunk 无需重算）。 */
    private static byte[] stripPng(byte[] data) {
        ByteArrayOutputStream out = new ByteArrayOutputStream(data.length);
        out.write(data, 0, 8);
        int pos = 8;
        while (pos + 8 <= data.length) {
            long chunkLength = readUint32BE(data, pos);
            // chunk 布局：length(4) + type(4) + data(chunkLength) + crc(4)
            long total = 12L + chunkLength;
            if (chunkLength > Integer.MAX_VALUE || pos + total > data.length) {
                return null;
            }
            boolean exif = data[pos + 4] == 'e' && data[pos + 5] == 'X' && data[pos + 6] == 'I' && data[pos + 7] == 'f';
            if (!exif) {
                out.write(data, pos, (int) total);
            }
            pos += (int) total;
            if (data[pos - (int) total + 4] == 'I' && data[pos - (int) total + 5] == 'E'
                    && data[pos - (int) total + 6] == 'N' && data[pos - (int) total + 7] == 'D') {
                break;
            }
        }
        return out.toByteArray();
    }

    /** WebP：RIFF chunk 遍历，丢弃 EXIF chunk 并按 even 对齐重算 RIFF 总长。 */
    private static byte[] stripWebP(byte[] data) {
        ByteArrayOutputStream body = new ByteArrayOutputStream(data.length);
        int pos = 12;
        while (pos + 8 <= data.length) {
            long chunkSize = readUint32LE(data, pos + 4);
            long padded = chunkSize + (chunkSize % 2);
            if (chunkSize > Integer.MAX_VALUE || pos + 8 + padded > data.length) {
                return null;
            }
            boolean exif = data[pos] == 'E' && data[pos + 1] == 'X' && data[pos + 2] == 'I' && data[pos + 3] == 'F';
            if (!exif) {
                body.write(data, pos, (int) (8 + padded));
            }
            pos += (int) (8 + padded);
        }
        byte[] chunks = body.toByteArray();
        byte[] result = new byte[12 + chunks.length];
        System.arraycopy(data, 0, result, 0, 12);
        System.arraycopy(chunks, 0, result, 12, chunks.length);
        writeUint32LE(result, 4, result.length - 8);
        return result;
    }

    private static boolean isPngSignature(byte[] data) {
        return (data[0] & 0xFF) == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47
                && data[4] == 0x0D && data[5] == 0x0A && data[6] == 0x1A && data[7] == 0x0A;
    }

    private static long readUint32BE(byte[] data, int offset) {
        return ((data[offset] & 0xFFL) << 24) | ((data[offset + 1] & 0xFFL) << 16)
                | ((data[offset + 2] & 0xFFL) << 8) | (data[offset + 3] & 0xFFL);
    }

    private static long readUint32LE(byte[] data, int offset) {
        return (data[offset] & 0xFFL) | ((data[offset + 1] & 0xFFL) << 8)
                | ((data[offset + 2] & 0xFFL) << 16) | ((data[offset + 3] & 0xFFL) << 24);
    }

    private static void writeUint32LE(byte[] target, int offset, long value) {
        target[offset] = (byte) value;
        target[offset + 1] = (byte) (value >>> 8);
        target[offset + 2] = (byte) (value >>> 16);
        target[offset + 3] = (byte) (value >>> 24);
    }
}
