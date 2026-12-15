package com.yuwen.visionspace.utils;

import com.yuwen.visionspace.config.RecommendConfig;
import com.yuwen.visionspace.model.entity.Picture;
import com.yuwen.visionspace.model.entity.PictureStats;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * 评分量纲：互动分项必须能覆盖 [0,1] 量级，而不是被固定分母压成常数级别的小数；
 * 同新鲜度/质量下高互动图必须高于低互动图。
 */
class HomeRecommendScoreCalculatorTest {

    private HomeRecommendScoreCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new HomeRecommendScoreCalculator();
        ReflectionTestUtils.setField(calculator, "recommendConfig", new RecommendConfig());
    }

    private Picture freshPicture() {
        Picture picture = new Picture();
        picture.setCreateTime(LocalDateTime.now());
        picture.setPicWidth(1920);
        picture.setPicHeight(1080);
        picture.setPicFormat("webp");
        return picture;
    }

    private PictureStats stats(long views, long likes, long collects, long downloads, long shares, long impressions) {
        PictureStats s = new PictureStats();
        s.setViewCount(views);
        s.setLikeCount(likes);
        s.setCollectCount(collects);
        s.setDownloadCount(downloads);
        s.setShareCount(shares);
        s.setImpressionCount(impressions);
        return s;
    }

    @Test
    void engagementRangeCoversFullUnitInterval() {
        Picture picture = freshPicture();
        double low = calculator.calculateScore(picture, stats(0, 0, 0, 0, 0, 0));
        double high = calculator.calculateScore(picture, stats(1_000_000, 1_000_000, 1_000_000, 1_000_000, 1_000_000, 1_000_000));
        // 满分互动（每计数 log1p≈13.8/15 * 0.7/0.7）应显著拉开差距，且高互动图严格占优
        assertTrue(high - low > 0.3, "engagement swing must match configured 0.40 weight, got " + (high - low));
        assertTrue(high > low);
    }

    @Test
    void noImpressionConversionIsNotConstantHalf() {
        Picture picture = freshPicture();
        RecommendConfig cfg = new RecommendConfig();
        // 去掉其它分项，只看转化分项对新图是否仍给固定 0.5
        cfg.setEngagementWeight(0.0);
        cfg.setFreshnessWeight(0.0);
        cfg.setQualityWeight(0.0);
        cfg.setConversionWeight(1.0);
        cfg.setManualWeight(0.0);
        ReflectionTestUtils.setField(calculator, "recommendConfig", cfg);
        double noExposure = calculator.calculateScore(picture, stats(0, 0, 0, 0, 0, 0));
        double highCtr = calculator.calculateScore(picture, stats(0, 10, 0, 0, 0, 100));
        assertTrue(noExposure < 0.5, "unexposed image must not get a free 0.5, got " + noExposure);
        assertTrue(highCtr > noExposure);
    }
}
