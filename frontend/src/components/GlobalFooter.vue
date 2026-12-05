<template>
  <footer class="global-footer">
    <div class="footer-inner">
      <div class="footer-grid">
        <div class="footer-brand">
          <a href="/" class="footer-logo vs-focus-ring">
            <img src="@/assets/logo.svg" alt="" width="28" height="28" />
            <span class="footer-logo-text">VisionSpace</span>
          </a>
          <p class="footer-description">视觉发现与 AI 创作协同空间</p>
        </div>

        <div class="footer-section">
          <h4 class="footer-title">产品</h4>
          <ul class="footer-links">
            <li><a href="/" class="vs-focus-ring">主页</a></li>
            <li><a href="/explore" class="vs-focus-ring">探索图库</a></li>
            <li><a href="/agent" class="vs-focus-ring">SpaceMind</a></li>
          </ul>
        </div>

        <div class="footer-section">
          <h4 class="footer-title">工作区</h4>
          <ul class="footer-links">
            <li><a href="/my_space" class="vs-focus-ring">我的空间</a></li>
            <li><a href="/add_space" class="vs-focus-ring">创建空间</a></li>
            <li><a href="/add_picture" class="vs-focus-ring">上传图片</a></li>
          </ul>
        </div>

        <div class="footer-section">
          <h4 class="footer-title">账户</h4>
          <ul class="footer-links">
            <li><a href="/user/center" class="vs-focus-ring">用户中心</a></li>
            <li><a href="/user/login" class="vs-focus-ring">登录</a></li>
            <li><a href="/user/register" class="vs-focus-ring">注册</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <p>&copy; 2026 VisionSpace · Crafted by 周can &amp; yuwen</p>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts"></script>

<style lang="less" scoped>
.global-footer {
  width: 100%;
  background: color-mix(in oklab, var(--vs-surface) 76%, var(--vs-canvas));
  border-top: 1px solid var(--vs-rule);
  padding: var(--vs-space-40) var(--vs-space-24) var(--vs-space-24);
  font-family: var(--vs-font-sans);
}

.footer-inner {
  max-width: 1392px;
  margin: 0 auto;
}

.footer-grid {
  display: grid;
  grid-template-columns: 1.8fr repeat(3, minmax(0, 1fr));
  gap: var(--vs-space-32) var(--vs-space-24);
  margin-bottom: var(--vs-space-32);
}

.footer-brand {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
}

.footer-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  border-radius: var(--vs-radius-sm);
  text-decoration: none;

  img {
    display: block;
    width: 28px;
    height: 28px;
    border-radius: var(--vs-radius-sm);
  }
}

.footer-logo-text {
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.015em;
  color: var(--vs-ink);
}

.footer-description {
  margin: 0;
  max-width: 280px;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  color: var(--vs-ink-muted);
}

.footer-section {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
}

.footer-title {
  margin: 0;
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
  letter-spacing: 0.04em;
}

.footer-links {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-8);

  a {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    border-radius: var(--vs-radius-xs);
    font-size: var(--vs-text-body);
    line-height: var(--vs-leading-body);
    color: var(--vs-ink-muted);
    text-decoration: none;
    transition: color var(--vs-duration-hover) var(--vs-ease-out);

    &:hover {
      color: var(--vs-accent);
    }
  }
}

.footer-bottom {
  padding-top: var(--vs-space-20);
  border-top: 1px solid var(--vs-rule);
  text-align: center;

  p {
    margin: 0;
    font-size: var(--vs-text-caption);
    line-height: var(--vs-leading-caption);
    color: var(--vs-ink-muted);
  }
}

@media (max-width: 900px) {
  .footer-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--vs-space-24);
  }

  .footer-brand {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .global-footer {
    padding: var(--vs-space-24) var(--vs-space-16) var(--vs-space-20);
  }

  .footer-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--vs-space-20);
    margin-bottom: var(--vs-space-24);
  }
}
</style>
