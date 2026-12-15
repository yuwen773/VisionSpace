package com.yuwen.visionspace.utils;

import com.yuwen.visionspace.config.RecommendConfig;
import com.yuwen.visionspace.model.entity.Picture;
import com.yuwen.visionspace.model.entity.PictureStats;
import org.springframework.stereotype.Component;

import jakarta.annotation.Resource;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * 首页推荐评分计算器
 */
@Component
public class HomeRecommendScoreCalculator {

    // 权重配置
    @Resource
    private RecommendConfig recommendConfig;

    // 互动权重细分
    private static final double VIEW_WEIGHT = 0.15;
    private static final double LIKE_WEIGHT = 0.15;
    private static final double COLLECT_WEIGHT = 0.15;
    private static final double DOWNLOAD_WEIGHT = 0.15;
    private static final double SHARE_WEIGHT = 0.10;
    /** 互动细分权重之和：归一化必须按它缩放，否则名义 0.40 权重实际只贡献不到 0.045 的摆幅。 */
    private static final double ENGAGEMENT_SUB_WEIGHT_SUM =
            VIEW_WEIGHT + LIKE_WEIGHT + COLLECT_WEIGHT + DOWNLOAD_WEIGHT + SHARE_WEIGHT;
    // 互动评分归一化分母 (假设 log1p 最大值约为 15)
    private static final double ENGAGEMENT_MAX_LOG_VALUE = 15.0;

    /**
     * 计算推荐评分
     */
    public double calculateScore(Picture picture, PictureStats stats) {
        double engagementScore = calculateEngagementScore(stats);
        double freshnessScore = calculateFreshnessScore(picture);
        double qualityScore = calculateQualityScore(picture);
        double conversionScore = calculateConversionScore(stats);
        double manualScore = calculateManualScore();

        return recommendConfig.getEngagementWeight() * engagementScore
             + recommendConfig.getFreshnessWeight() * freshnessScore
             + recommendConfig.getQualityWeight() * qualityScore
             + recommendConfig.getConversionWeight() * conversionScore
             + recommendConfig.getManualWeight() * manualScore;
    }

    /**
     * 互动评分 (对数平滑后的加权求和)
     */
    private double calculateEngagementScore(PictureStats stats) {
        double viewScore = Math.log1p(stats == null ? 0 : stats.getViewCount()) * VIEW_WEIGHT;
        double likeScore = Math.log1p(stats == null ? 0 : stats.getLikeCount()) * LIKE_WEIGHT;
        double collectScore = Math.log1p(stats == null ? 0 : stats.getCollectCount()) * COLLECT_WEIGHT;
        double downloadScore = Math.log1p(stats == null ? 0 : stats.getDownloadCount()) * DOWNLOAD_WEIGHT;
        double shareScore = Math.log1p(stats == null ? 0 : stats.getShareCount()) * SHARE_WEIGHT;

        // 归一化到 [0, 1]：先扣掉子权重之和的量纲，让互动分项与其它分项同为 [0,1]
        double rawScore = viewScore + likeScore + collectScore + downloadScore + shareScore;
        return Math.min(1.0, rawScore / (ENGAGEMENT_SUB_WEIGHT_SUM * ENGAGEMENT_MAX_LOG_VALUE));
    }

    /**
     * 新鲜度评分 (指数衰减)
     * 新图片得分高，老图片得分低
     */
    private double calculateFreshnessScore(Picture picture) {
        if (picture.getCreateTime() == null) {
            return 0.0;
        }
        LocalDateTime now = LocalDateTime.now();
        Instant createInstant = picture.getCreateTime().toInstant();
        LocalDateTime createTime = createInstant.atZone(ZoneId.systemDefault()).toLocalDateTime();
        long hours = Duration.between(createTime, now).toHours();
        // e^(-rate * hours), hours=0 时为 1, hours=24 时约为 0.3
        return Math.exp(-recommendConfig.getTimeDecayRate() * hours);
    }

    /**
     * 质量评分 (基于图片尺寸和格式)
     */
    private double calculateQualityScore(Picture picture) {
        if (picture.getPicWidth() == null || picture.getPicHeight() == null) {
            return 0.5;
        }
        // 基于分辨率的质量评估 (1080p 为基准)
        long pixels = picture.getPicWidth() * picture.getPicHeight();
        double score = Math.min(1.0, pixels / (1920.0 * 1080.0));
        // 图片格式加权 (webp/png 优于 jpg/jpeg)
        if (picture.getPicFormat() != null) {
            String format = picture.getPicFormat().toLowerCase();
            if ("webp".equals(format) || "png".equals(format)) {
                score = Math.min(1.0, score + 0.1);
            }
        }
        return score;
    }

    /**
     * 转化评分 (基于 CTR)
     */
    private double calculateConversionScore(PictureStats stats) {
        long impressions = stats == null || stats.getImpressionCount() == null ? 0 : stats.getImpressionCount();
        long clicks = stats == null ? 0
                : (stats.getLikeCount() == null ? 0 : stats.getLikeCount())
                    + (stats.getCollectCount() == null ? 0 : stats.getCollectCount())
                    + (stats.getShareCount() == null ? 0 : stats.getShareCount());
        // 带先验的平滑 CTR：无曝光新图不再是固定 0.5（与有真实转化同等），
        // 先验 1 次点击 / 50 次曝光（2% 基准），避免小样本噪声直接拉满或清零
        double ctr = (clicks + 1.0) / (impressions + 50.0);
        return Math.min(1.0, ctr * 10); // CTR 10% 为满分
    }

    /**
     * 人工评分 (预留字段, 管理员可以手动调整)
     */
    private double calculateManualScore() {
        // 人工评分尚未实现：返回 0 而非常量 0.5，避免给所有图片叠加一个无意义的固定分
        return 0.0;
    }
}