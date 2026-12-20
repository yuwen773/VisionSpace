package com.yuwen.visionspace.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.yuwen.visionspace.mapper.PictureFileMapper;
import com.yuwen.visionspace.model.entity.PictureFile;
import com.yuwen.visionspace.model.enums.PictureFileStatusEnum;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 额度统计：只统计所有者名下 TEMP/ACTIVE 记录，并在数据库内求和。
 */
class PictureFileServiceImplTest {

    @Test
    void usedBytesSumsInDatabaseWithOwnerAndStatusFilter() {
        PictureFileMapper mapper = mock(PictureFileMapper.class);
        PictureFileServiceImpl service = new PictureFileServiceImpl();
        ReflectionTestUtils.setField(service, "baseMapper", mapper);
        List<Object> rows = new ArrayList<>();
        rows.add(new BigDecimal("1234"));
        when(mapper.selectObjs(any())).thenReturn(rows);

        assertEquals(1234L, service.usedBytes(42L));

        ArgumentCaptor<QueryWrapper<PictureFile>> captor = ArgumentCaptor.forClass(QueryWrapper.class);
        verify(mapper).selectObjs(captor.capture());
        QueryWrapper<PictureFile> wrapper = captor.getValue();
        String segment = wrapper.getSqlSegment();
        assertTrue(segment.contains("owner_user_id"), segment);
        assertTrue(segment.contains("status"), segment);
        List<Object> params = new ArrayList<>(wrapper.getParamNameValuePairs().values());
        assertTrue(params.contains(42L), params.toString());
        assertTrue(params.contains(PictureFileStatusEnum.TEMP.getValue()), params.toString());
        assertTrue(params.contains(PictureFileStatusEnum.ACTIVE.getValue()), params.toString());
    }

    @Test
    void usedBytesReturnsZeroForNoRowsAndNullOwner() {
        PictureFileMapper mapper = mock(PictureFileMapper.class);
        PictureFileServiceImpl service = new PictureFileServiceImpl();
        ReflectionTestUtils.setField(service, "baseMapper", mapper);
        when(mapper.selectObjs(any())).thenReturn(new ArrayList<>());

        assertEquals(0L, service.usedBytes(7L));
        assertEquals(0L, service.usedBytes(null));
        verify(mapper, times(1)).selectObjs(any());
    }
}
