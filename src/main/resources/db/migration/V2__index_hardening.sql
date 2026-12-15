-- 公开图库推荐查询的部分索引与冗余索引清理。
-- 热门/最新/优质推荐的过滤条件恒为 review_status=1 AND space_id IS NULL AND is_delete=0，
-- 部分索引只收录公开候选行；claim_token 部分索引支撑聚合领取后的按令牌回查。
CREATE INDEX ix_picture_public_recent ON picture (create_time DESC, id DESC)
    WHERE review_status = 1 AND space_id IS NULL AND is_delete = 0;
COMMENT ON INDEX ix_picture_public_recent IS '公开图库最新推荐分页';
CREATE INDEX ix_picture_public_pixels ON picture ((pic_width::bigint * pic_height), id DESC)
    WHERE review_status = 1 AND space_id IS NULL AND is_delete = 0
      AND pic_width IS NOT NULL AND pic_height IS NOT NULL;
COMMENT ON INDEX ix_picture_public_pixels IS '公开图库优质推荐像素排序';
CREATE INDEX ix_user_picture_action_claim_token ON user_picture_action (claim_token, id)
    WHERE is_accumulated = 0;
COMMENT ON INDEX ix_user_picture_action_claim_token IS '行为聚合按领取令牌回查';
-- 单列索引是复合索引的左前缀，删除以降低写放大（左前缀查询仍可由复合索引服务）
DROP INDEX IF EXISTS ix_picture_review_status;
DROP INDEX IF EXISTS ix_user_picture_action_is_processed;
