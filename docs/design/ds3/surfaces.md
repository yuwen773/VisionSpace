# 页面与组件落地契约

使用 [参考图登记](references.md)，保持现有真实路由和接口；图稿只决定视觉，不决定新增功能。匿名/登录/权限细节由后端与产品契约决定，不能因视觉统一改变访问权。

| 表面 | 首屏任务 | 必保 | 需收口 |
|---|---|---|---|
| Landing | 搜索或开始探索 | 单一主行动、简短主张、优质图片 | 缩小标题，去掉重复入口，品牌光带有限；没有真实数据不显示统计 |
| Explore | 搜索、筛选、浏览 | 直接展示作品、保留搜索/筛选/滚动状态 | 无解释 Hero，图片尽早出现；hover/focus/touch 操作一致 |
| Picture detail | 查看、收藏、保存、分享 | 原图比例、真实来源及权限、返回上下文 | 只列真实元数据；不重复收藏动作；AI入口仅在现有能力支持时显示 |
| Personal space | 组织自己的资产 | 真实空间名称、容量、上传、检索、批量操作 | 个人/团队权限明确；导航与标题不重复；不凭图新增文件夹/回收站 |
| Team space | 协作、管理成员与作品 | 真实团队、成员角色、权限、资源 | 无权限操作隐藏或合理禁用；项目、邀请方式以实际实现为准 |
| SpaceMind | 对话、检索及结果使用 | 会话导航、附件、流式、取消、恢复、来源、候选素材 | 不增加医疗功能；生成、相似图、保存等必须核验真实接口；不同时放停止和发送 |
| User center | 账户管理及个人内容 | 头像、用户名、现有资料/设置 | 不展示虚构 Pro、位置、统计或社交能力；不强制大头图 |
| Auth | 完成登录/注册 | 真实认证方式、明确 label、验证、错误、回跳 | 背景装饰不干扰表单；仅一个注册入口；不擅自接 Apple/Google 等 |
| Admin | 业务处理 | 原有操作密度、权限及数据状态 | 保留现有专业组件，G0；单独审计后决定是否迁移 |

## 交互状态矩阵

| 组件 | 必验状态 |
|---|---|
| 按钮 | default / hover / pressed / focus-visible / disabled / loading（异步） |
| 输入 | empty / filled / focus / disabled / error / readonly（适用）；错误关联字段 |
| 选择与导航 | unselected / selected / focus / disabled；状态有语义 |
| 图片 | initial / loaded / missing / retry / hover / focus / selected（批量） |
| 浮层 | open / close / Esc / outside / focus return / viewport collision |
| 上传 | queued / uploading / processing / success / error / cancel（后端支持） |
| AI | ready / sending / streaming / stopped / failed / retry / completed；真实事件驱动，不伪造进度 |

桌面、平板、移动不是同比缩小的海报。移动端表单保持 label 与 44px 操作区，输入区随软键盘调整，侧栏按需抽屉，底部导航避免覆盖图片与发送按钮；图稿未提供这些完整状态的实现证据。管理端、微信小程序另做针对性验证，不机械移植玻璃。
