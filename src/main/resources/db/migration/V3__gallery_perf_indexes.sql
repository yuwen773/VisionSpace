-- 公开图库检索、推荐与空间分析热路径索引。
-- 只新增索引与受信任扩展，不改表结构、不建触发器；查询语义由应用层保持。
-- 部分索引谓词与公开图库查询一致：is_delete = 0 AND review_status = 1 AND space_id IS NULL。
--
-- 本迁移在事务外执行（见同名 .conf），所有索引使用 CONCURRENTLY 构建/删除，
-- 避免大表上长时间持有 SHARE/ACCESS EXCLUSIVE 锁阻塞图库读写。
-- 若并发建索引中途失败，PostgreSQL 会留下 INVALID 索引：需 DROP INDEX CONCURRENTLY
-- 清理后执行 flyway repair 再重试本迁移。

-- 1. 子串搜索：3 字符及以上由 lower(...) 的 pg_trgm 索引服务；1-2 字符（常见中文短词）
--    没有可提取的三元组，由字符集合 GIN 索引服务，应用层同时保留原 ILIKE 条件做精确复核。
--    trigram 索引建在 lower(...) 表达式上：只有应用层显式追加的 >=3 字符条件能命中它，
--    1-2 字符的原 ILIKE 不会被 planner 误选成全索引扫描。
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX CONCURRENTLY ix_picture_public_name_trgm ON picture USING gin ((lower(name)) gin_trgm_ops)
    WHERE is_delete = 0 AND review_status = 1 AND space_id IS NULL;
COMMENT ON INDEX ix_picture_public_name_trgm IS '公开图库名称 3 字符以上子串搜索（pg_trgm）';

CREATE INDEX CONCURRENTLY ix_picture_public_introduction_trgm ON picture USING gin ((lower(introduction)) gin_trgm_ops)
    WHERE is_delete = 0 AND review_status = 1 AND space_id IS NULL;
COMMENT ON INDEX ix_picture_public_introduction_trgm IS '公开图库简介 3 字符以上子串搜索（pg_trgm）';

CREATE INDEX CONCURRENTLY ix_picture_public_name_chars ON picture USING gin (string_to_array(lower(name), NULL))
    WHERE is_delete = 0 AND review_status = 1 AND space_id IS NULL;
COMMENT ON INDEX ix_picture_public_name_chars IS '公开图库名称 1-2 字符搜索（字符集合）';

CREATE INDEX CONCURRENTLY ix_picture_public_introduction_chars ON picture USING gin (string_to_array(lower(introduction), NULL))
    WHERE is_delete = 0 AND review_status = 1 AND space_id IS NULL;
COMMENT ON INDEX ix_picture_public_introduction_chars IS '公开图库简介 1-2 字符搜索（字符集合）';

-- 2. 分类筛选 + 最新排序与计数。
CREATE INDEX CONCURRENTLY ix_picture_public_category_recent ON picture (category, create_time DESC, id DESC)
    WHERE is_delete = 0 AND review_status = 1 AND space_id IS NULL;
COMMENT ON INDEX ix_picture_public_category_recent IS '公开图库分类筛选、排序与计数';

-- 3. 优质推荐的像素排序索引：覆盖计数需要的列，使计数可以走 Index Only Scan；
--    替换 V2 的同类索引，避免两份相同表达式索引叠加写放大。
CREATE INDEX CONCURRENTLY ix_picture_public_pixels_cover ON picture ((pic_width::bigint * pic_height), id DESC)
    INCLUDE (pic_width, pic_height)
    WHERE review_status = 1 AND space_id IS NULL AND is_delete = 0
      AND pic_width IS NOT NULL AND pic_height IS NOT NULL;
COMMENT ON INDEX ix_picture_public_pixels_cover IS '公开图库优质推荐像素排序与计数';
DROP INDEX CONCURRENTLY IF EXISTS ix_picture_public_pixels;

-- 4. 空间分析聚合覆盖索引（原实现把整列拉进 JVM 求和/分桶）。
CREATE INDEX CONCURRENTLY ix_picture_analyze_size ON picture (space_id, pic_size) WHERE is_delete = 0;
COMMENT ON INDEX ix_picture_analyze_size IS '空间分析按范围统计图片数量与体积';

CREATE INDEX CONCURRENTLY ix_picture_analyze_category ON picture (space_id, category) INCLUDE (pic_size) WHERE is_delete = 0;
COMMENT ON INDEX ix_picture_analyze_category IS '空间分析按范围分组统计分类与体积';

-- 5. 热门推荐候选：按互动量表达式有序扫描，避免每次缓存未命中全表计算并排序。
CREATE INDEX CONCURRENTLY ix_picture_stats_engagement ON picture_stats
    ((0.15 * ln(1.0 + view_count) + 0.15 * ln(1.0 + like_count) + 0.15 * ln(1.0 + collect_count)
      + 0.15 * ln(1.0 + download_count) + 0.10 * ln(1.0 + share_count)) DESC, picture_id ASC);
COMMENT ON INDEX ix_picture_stats_engagement IS '热门推荐候选互动分排序';

-- 新建索引与表达式索引后刷新统计信息，避免迁移完成初期的查询计划退化。
ANALYZE picture;
ANALYZE picture_stats;
