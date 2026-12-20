package com.yuwen.visionspace.service.impl;

import com.yuwen.visionspace.manager.auth.PictureContentAuthManager;
import com.yuwen.visionspace.manager.storage.PictureStorageService;
import com.yuwen.visionspace.mapper.PictureMapper;
import com.yuwen.visionspace.model.entity.PictureFile;
import com.yuwen.visionspace.service.PictureFileService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * 批量缩略图入口解析：一次资源查询覆盖整页，且只返回存在有效缩略图的图片。
 */
@ExtendWith(MockitoExtension.class)
class PictureContentServiceImplTest {

    @Mock
    private PictureMapper pictureMapper;

    @Mock
    private PictureFileService pictureFileService;

    @Mock
    private PictureContentAuthManager pictureContentAuthManager;

    @Mock
    private PictureStorageService pictureStorageService;

    @InjectMocks
    private PictureContentServiceImpl service;

    @Test
    void thumbnailEndpointsResolvesBatchOnceAndKeepsOnlyActiveThumbnails() {
        when(pictureFileService.listActiveByPictures(anyCollection())).thenReturn(List.of(
                file(1L, "thumbnail"),
                file(2L, "original"),
                file(3L, "preview"),
                file(4L, "thumbnail")));

        Map<Long, String> result = service.thumbnailEndpoints(List.of(1L, 2L, 3L, 4L, 5L));

        assertEquals(Map.of(
                1L, "/picture/content/1/thumbnail",
                4L, "/picture/content/4/thumbnail"), result);
        verify(pictureFileService, times(1)).listActiveByPictures(anyCollection());
        verify(pictureFileService, never()).findActive(anyLong(), anyString());
    }

    @Test
    void thumbnailEndpointsSkipsQueryForEmptyInput() {
        assertTrue(service.thumbnailEndpoints(List.of()).isEmpty());
        verifyNoInteractions(pictureFileService);
    }

    private PictureFile file(Long pictureId, String kind) {
        PictureFile file = new PictureFile();
        file.setPictureId(pictureId);
        file.setKind(kind);
        return file;
    }
}
