# dsh-github-copilot-accounts

为 DSH（DeepSeek Harness）**桌面版**提供 GitHub Copilot **多账号与会话账号绑定**：设备码登录、全局默认、多账号切换、按 Session 固定账号路由、套餐与当前用量展示。当前分支使用 `DSH 0.2.2-rc.1` 的 Settings/ConfigEditor 接口；以前版本的兼容记录不适用于这次接口改动。

## 当前候选版的范围

当前候选版包含 PR #4 引入的 **按原生 DSH Session 独立选择 Copilot 账号的路由和 Remote 基础能力**，以及账号外观和设置跳转修复：

- 每个账号使用独立凭据映射，内部仍复用 DSH 的原生 `github-copilot` provider 和协议实现。
- 固定账号路由与受管理的全局默认路由分离；会话选择不覆盖全局模型偏好。
- 请求准备后固定账号；缺失、删除、禁用或不支持当前模型的账号明确失败，不换用其他账号。
- provider replay、推理签名和传输 affinity 按实际账号隔离；切号不删除聊天或工具结果，也不静默重跑整轮/工具。
- 恢复、普通 fork 和新原生子代理保留对应的会话选择边界；已有子代理不随父会话后续选择重绑。

**此候选版不包含新的会话账号菜单、原生头像资源池或手动刷新模型按钮。** 底部徽标明确标为“全局默认”，其账号切换动作改变的是全局默认，不是专属 Session 绑定；专用会话 UI 留待后续 PR。

## 特性

- 设备码登录与 GitHub.com / GitHub Enterprise Cloud 多账号管理；不同域名下的同名账号可独立并存。
- Session 账号路由、受保护的 `copilotAccounts` Remote，以及按账号隔离的 OAuth 凭据和 replay。
- 设置页、底部徽标及展开面板统一显示**已用**比例；无限额度和未知用量不伪造百分比。
- 设置页按账号展示紧凑用量，并提供按账号百分比归一化的合计与 UTC 月进度参考。
- 模型目录仅在用户未配置时兜底填充；已有自定义目录和 overrides 不覆盖。
- 中英双语、凭据安全托管、头像失败后单次资料刷新。

## 自定义模型列表

在「设置 → Copilot 账号」的账号卡片上点「管理模型：排序与隐藏」。默认保留原始顺序。切换预设即可预览，点击保存才对该账号生效；取消会放弃草稿。

- **各家族当代最新款优先**：按模型 ID 推断家族、系列和数字版本，在最高主版本中优先显示各系列最新版，不代表实际发布日期。也可按家族、能力档位或原始顺序排列。能力和价格档位来自账号刷新；缺失时使用其他排序字段。
- 点击图钉把常用模型加入置顶区（按点击顺序排列）。置顶区可以单独拖动，不影响普通模型的预设。取消置顶后按当前预设或手动顺序归位。隐藏置顶项会保留置顶位置；主动置顶隐藏的普通模型会同时恢复显示。
- 点左侧手柄可直接移到组首或组尾，也可拖动或用箭头逐行调整。移到顶部不等于置顶。只置顶或隐藏时，新模型仍按当前预设插入；手动重排普通模型后，新模型按所选预设排在手动列表后面。重新应用预设会清除普通模型的手动顺序，但保留置顶和隐藏项。
- 隐藏项在编辑器中仍可逐个恢复或全部恢复。至少保留一个可见模型。只改变此账号的托管选择列表，不改变授权、默认模型或已选会话；隐藏不是访问控制。远端客户端可能需要重新进入会话以刷新列表。

## 相关讨论

- [#3：Session 账号路由与切换](https://github.com/JacobCodeShow/dsh-github-copilot-accounts/issues/3)
- [#5：GHE 头像资料刷新和失败恢复](https://github.com/JacobCodeShow/dsh-github-copilot-accounts/issues/5)
- [#7：会话账号 UI、当前用量和头像复用](https://github.com/JacobCodeShow/dsh-github-copilot-accounts/issues/7)
- [#8：手动模型刷新](https://github.com/JacobCodeShow/dsh-github-copilot-accounts/issues/8)

## 设置页比较口径

两个或以上账号才显示“合计已用”（例如 `100% / 200%`）。这是按每账号 100% 归一化相加的查看辅助，不是加权 AI credits 金额或独立／共享计费池的余额。缺失用量显示未知；无限额度不假装成有限的 100%。

黄色游标表示 UTC 日历月已经过的比例，仅供与当前用量对照，并非账号的实际计费周期、月末预测或历史趋势。数据仍来自现有账号接口，不新增请求或存储采样。

设置页与底部徽标展示的是全局账号信息；Session 专属账号选择目前通过 Host Remote/API 提供，会话账号菜单留待后续 UI 工作。头像沿用单次资料刷新与失败恢复，不代理图片，也不维护头像资源池。

账号页的卡片、控件和用量颜色使用 DSH 主题变量，随变量更新即时生效。账号浮层声明为有名称的 `role="dialog"`，可被 `dsh-plugin-wallpaper-engine` 的浮层配色规则识别；未安装壁纸引擎时保留 DSH 默认菜单材质。客户端源码修改后仍需 `npm run build`，再重启 DSH 加载新产物。

## 前置要求

- 接口验证目标：DSH desktop `0.2.2-rc.1`、Cordis `4.1.x`；其他版本需要额外验证。
- 本次候选版新增对照 DSH `0.2.2-rc.3` 的账号界面和设置跳转；这不代表真实账号或全部原生能力已验收。
- 有效的 GitHub Copilot 订阅。
- DSH 的原生 OAuth、credentials 和普通原生 Session 服务。

只支持 GitHub.com 与 GitHub Enterprise Cloud 的 `*.ghe.com` 域名。外部 ACP/Codex 会话、显式 API-key/认证覆盖和非原生端点不应被猜作某个 OAuth 账号。

## 安装和更新

当前候选版本为 `0.3.8-dsh-0.2.2-rc.3`，不代表已经对外发布。发布前用 DSH 插件管理器安装本地 `.tgz` 验收；GitHub 预发布成功后，从该 Release 的 Assets 下载 `.tgz` 即可导入更新，不依赖 npm 登录或发布授权。仅在可选 npm 发布成功后，才可在包安装入口显式指定 `dsh-github-copilot-accounts@next`。安装、更新、移除后完整退出并重启 DSH。

GitHub 自动提供的 Source code `.zip` / `.tar.gz` 是源码归档，不等同于包含客户端构建产物的 npm 安装包。Assets 中的 `.tgz.sha256` 用于验证 `.tgz` 的 SHA-256。`next` 不保证被所有 DSH 市场源隔离；正式安装前检查实际版本与宿主要求。

客户端语言注册随插件生命周期释放。若旧版本已经遗留同名 locale 导致入口消失，需重新加载整个页面或重启；新版本不会删除其他活跃实例的语言资源或吞掉冲突异常。

原生组合已经提供 authorization 服务，不能重复挂载。受管理默认策略使用标准 composition 消费者隔离，不替换原始全局服务。若运行中修改或撤回该隔离出现 `COPILOT_RESTART_REQUIRED`，正常退出后重启，不能热回退为其他账号。

出站代理和网络策略由 DSH 启动器负责；插件使用普通 `fetch`，不修改进程全局 fetch/dispatcher，也不记录代理 URL。

## 账号管理

1. 设置侧栏打开「Copilot 账号」。
2. 添加 GitHub.com 或 GitHub Enterprise Cloud 账号；企业域名应为 `company.ghe.com`。
3. 使用页面给出的设备码和验证链接完成授权。
4. 登录成功后新账号成为全局默认，旧槽位保留。

也可点击输入栏下方「全局默认」徽标，在展开面板中点击齿轮，跳转到设置中的「Copilot 账号」。

账号按归一化域名与用户名区分，id 由 Host 返回；客户端不拼接凭据 key。同域重新授权复用原槽位，跨域同名账号并存。恢复账号同样按 id 操作。已经因旧版本覆盖丢失的授权不能凭空恢复，需要重新登录。

上游设置页的「设为默认」仍是全局动作。新会话功能另外提供受保护的账号路由和 `copilotAccounts` Remote；使用专属路由的 Session 不会被全局默认变更改写。

## Session 路由和 Remote

- `copilot-default`：请求准备时捕获实际匹配到的默认 OAuth 账号。
- `copilot-account-…`：固定账号的公开路由，id 为账号槽位的不可逆摘要。
- `copilotAccounts`：所属 Host 的原生 Remote，包含目录查询、Session 绑定及受限账号操作；只允许 owner，并验证实际 Session 资源权限。

普通原生模型选择器可见受管理路由。Remote 绑定使用现有模型/推理档位，目标账号不支持时拒绝，不替换模型。会话忙碌或只读时不接受新绑定；已经准备的请求不被随后选择改写。

原始 `github-copilot` replay、外来账号 replay 或无法证明 provenance 的状态按 provider-neutral 历史处理。有效同账号的必要推理签名不能因为临时网络错误而一概清除。身份校验包含实际 issuer 和长期授权的摘要，短期 access 更新不改变身份。

长上下文自动压缩使用本步已捕获的账号，而不是上一条已记录请求的账号；用户显式指定的摘要 provider/model 仍优先。条件压缩角色只通过原生 BasicCompaction 的 `summarize` 扩展点调整摘要路由，保留原始配置条目和 Surface 事务。原生压缩被禁用时保持禁用；压缩角色不是账号 Remote 的启动依赖。启用状态下若保护未就绪，相关请求明确失败，不能悄悄用旧账号摘要。压缩控制变更或新增账号需要未展开的精确模型策略时，须完整重启。

具体继承边界见 [Session 继承说明](docs/session-inheritance.md)。这些记录来自原生接口的离线合成测试，不代表真实账户端到端测试已完成。

## 运行原理

- 通过 `cordis.patch.yml` 生效：
  1. 注册本插件（host 侧提供 `/copilot-auth` 本地登录、账号、资料与用量接口，跨站 Origin 拒绝）
  2. 以 settings base 层预置 `github-copilot` 路由（用户 `settings.yaml` 可逐字段覆盖）
- 登录走 GitHub 设备码流（ghe.com 账号通过 pi-ai 的 Enterprise 域名提问进入对应端点）；**当前激活账号**的凭据存 `~/.dsh/.credentials.yaml`（强制 600 权限）的 `llm-pi-ai/github-copilot` 记录——pi-ai 的请求路径只读它并在请求中自动刷新；插件在同一凭据库的 `copilot-auth` scope 中维护各账号槽位，新槽位按归一化的域名与用户名隔离；「设为默认」= 把槽位 payload 原子写入主记录
- `/copilot-auth/accounts` 为每个账号返回 `id`（实际凭据槽位 key，不含 token 的不透明标识）；前端仅将它用于列表/菜单定位与 `activate`、`logout` 的 `{id}` 请求，用户名仅用于显示，不从用户名或域名自行拼装 id。旧客户端的 `{login}` 请求仅在用户名唯一匹配时兼容；多个域名下有同名账号时返回 `409`，客户端应重新读取账号列表并使用对应 `id`
- 账号身份（login/姓名/头像）取自 `api.<域名>/user`。`accounts` / `whoami` 查询按 5 分钟资料 TTL 刷新并合并同账号的并发请求，失败后缓存 1 分钟并保留原资料；该 TTL 是客户端策略，不代表头像签名有效期。刷新仅更新槽位的 `account` 元数据，不改主授权或 token 字段
- **头像加载恢复**：GHE 自定义头像可能返回带签名的完整 URL，前端原样加载，不提取签名或附带 OAuth token。图片失败时通过 `POST /copilot-auth/profile {id}` 请求新资料并仅重试一次（强制刷新有 30 秒冷却）；URL / 账号改变时重置失败状态。接口不接收任意 URL，不代理图片；重复失败保留首字母圆标，不无限重试
- 套餐与用量取自 `copilot_internal/user`，直接使用长期 refresh token 认证，结果按 grant 绑定缓存 5 分钟；Copilot 短期 token 刷新独立进行
- **模型目录兜底填充**：登录成功/切换账号时，取「凭据缓存的账号可用模型 ∩ pi-ai 内置目录」写入该路由的模型目录——仅当该路由尚未配置 `models` 且无 `modelOverrides` 时写入；目录已存在（含空列表）一律让路，插件启动/重启也绝不触碰用户 settings。同步失败经 `/copilot-auth/accounts` 的 `syncError` 字段暴露
- **存储兼容**：已有 `copilot-auth/account-<login>` 与 `recovered-*` 槽位保留原 key，不要求迁移或重新登录；同一归一化域名与用户名重新授权会复用已有槽位及其 id。v0.1.0 单账号升级时，首次打开账号页或再次登录会将旧主凭据自动快照为槽位。旧版本已经因跨域同名覆盖而丢失的授权无法凭空恢复，需要重新添加该账号

## 模型目录与用量

每账号的实际模型列表取 **账号可用模型 id ∩ 原生描述目录 ∩ 用户配置**，可能彼此不同；同一模型 id 不意味着相同账号权限。

## 已知边界

- **不提供模型目录刷新**：桌面版（0.2.2-rc.1）把 pi-ai 打包进只读的 `app.asar`，数据级目录补丁无法写入，故本插件不实现目录刷新。上游新增模型需随 DSH 升级获得；pi-ai 内置目录已描述的模型可在 Models 页手动添加
- **ghe.com 用量端点未实测**（实测账号为 github.com 组织账号）：企业账号的 `copilot_internal/user` 按 pi-ai token 端点同构推导为 `api.<域名>`；不可用时仅该卡显示「用量不可用」，登录/切换主流程不受影响
- 用量进度条依赖 `copilot_internal/user` 的响应字段（`copilot_plan` / `quota_snapshots.premium_interactions`），字段缺失或上游改名时对应元素自动隐藏
- 登录进行中不能并发发起第二次登录（409）
- 头像仍为 GitHub 外链；资料刷新与单次重试不能绕过桌面壳 CSP、网络或服务器拒绝访问，持续失败时回落为首字母圆标。不能仅凭图片响应的缓存时间判断 GHE 签名 URL 何时失效
- Models 页的凭据状态圆点只反映 API Key 引用，OAuth 登录成功后圆点仍可能显示未配置（外观问题，功能不受影响）
- 自行在 `cordis.patch.yml` patch `llm-pi-ai` 整段 config 会覆盖预置路由
- `settings.yaml` 的 `llm-pi-ai:` 节只能稀疏覆盖字段，无法删除预置路由本身（移除须卸载本插件）
- 路由前缀 `/copilot-auth` 两侧硬编码，不可配置
- DSH rc 版本耦合：当前验证基准为 `0.2.2-rc.1`，另有 `0.2.0-rc.1`、`0.1.7-rc.2` 兼容验证记录；peer 仅 `@deepseek-ai/cordis@^4.0.2`
- 模型目录只在「尚不存在」时由登录成功兜底填充一次，填充后归用户所有：账号新增的模型不会自动出现——pi-ai 内置目录已描述的模型在 Models 页手动添加即可
- 模型目录只写入 pi-ai 内置目录已描述的模型：目录快照外的新模型需随 DSH 升级获得

登录/设默认时，仅当 `github-copilot` 未配置 `models` 且无 `modelOverrides` 时填充空目录。配置通过公开 Settings/ConfigEditor 读取；区分用户明确设置与原生默认值，并以版本校验阻止覆盖并发编辑。已有目录（包括空列表）归用户所有，不能覆盖；配置读取失败不能按空目录处理。无法确认整体动态表达式的配置来源时明确拒绝而不猜测。新模型的 wire 描述仍需随 DSH 内置目录获得；插件不改写安装包。

全局短期 access 按原有建议间隔刷新；账号请求路径在未知、到期或建议刷新边界检查/更新授权与模型元数据。**这不是固定周期覆盖 Models 设置。** 显式手动模型刷新属于 #8 后续功能。

当前套餐和用量来自 `copilot_internal/user` 的 `quota_snapshots.premium_interactions`；返回字段缺失时显示未知，不能当成 0。旧字段名不能证明它一定等同于网页新 AI-credit 计费报告。插件没有用量历史、趋势或月底预测。

网页 `Usage billed to` 是付款主体选择。此 PR 不读取或修改它，不将组织 access 列表视作计费池，也不汇总未验证的付款方余额。

## 卸载和回退

卸载不删除 DSH 凭据记录或 Session 文件，但旧版本不认识新增的受管理/固定账号路由。这类会话回退后可能显示模型不可用；重新安装此功能恢复，或由用户显式选择旧版原生模型使用全局默认。插件不会后台把固定绑定转换成另一个账号。

## 开发与验证

使用环境已批准的 npm 源安装依赖，不在公开仓库记录本机私有源配置。

```sh
npm test
npm run build
npm pack --dry-run
```

| 路径 | 职责 |
|---|---|
| `cordis.patch.yml` | patch（本插件 entry / 预置路由） |
| `src/host.mjs` · `src/shared.mjs` | host 半区：登录状态机、本地账号/资料/用量接口、槽位/激活、模型目录兜底填充 |
| `src/client.jsx` | client 半区：Accounts 设置页（卡片/下拉/进度条）+ 双语文案 |
| `src/avatar-recovery.mjs` | client 单次头像恢复状态机与同账号请求去重（编入客户端产物） |
| `scripts/build-client.mjs` | client 打包（`__ModuleLoader__` CJS 工厂信封） |
| `lib/client.js` | 构建产物（入库，使 git 安装免构建） |

普通 Node 测试可直接运行。`*-native.test.mjs` 等原生集成测试需要测试代码指定的本地提取 DSH fixture；未提供时会跳过。它目前不是可随此仓库自动安装的 CI fixture，必须报告跳过数量，不能把本机通过结果当作维护者可直接复现的全部覆盖。

测试使用合成 grant、Session、协议或 RPC，不读取用户 credentials 文件，不请求真实账号/模型。JSONL 覆盖 codec/backend read/restore，不证明 writer/fsync/Windows 锁或崩溃恢复。

主题和设置跳转已在使用合成账号的独立浏览器页面验证，不代表真实 DSH 窗口或账号端到端验收。新的会话 UI 留在 #7 后续 PR。这里没有 `test:ui` 命令。

## 发布

版本后缀标记 DSH 接口目标，不代表真实 GHE 验收或已发布 npm 版本。只有推送与清单一致、且提交属于 `master` 的 `v*` tag 才会触发发布。`github-release` 任务构建测试后只打包一次，校验文件和哈希，再创建非 Latest 的 GitHub prerelease，将 `.tgz` 和 `.tgz.sha256` 上传为 Assets。它不查询 npm 发布状态，也不需要 npm Trusted Publisher 授权。

**npm 发布默认关闭。** 在仓库 Settings → Secrets and variables → Actions → Variables 中将 `NPM_PUBLISH_ENABLED` 设为字符串 `true` 后，独立 `npm` 任务才会运行。它在 GitHub 发布成功后下载同一运行保存的 tarball 和元数据，重新校验但不重新打包，再通过 OIDC 发布到 `next`。启用 npm 时仍须正确配置 Trusted Publisher；npm 查询、授权或发布失败会明确显示为失败，但不会删除或阻止已经完成的 GitHub 安装包发布。

失败重试复用原 tag 和提交；修改工作流不会改变旧 tag 对应的运行。已存在的 GitHub 附件或 npm 包必须与本次产物一致，不覆盖不同内容，不重新设置已经提升的渠道。附件全部下载核验成功前，GitHub Release 保持草稿。npm 网络或认证错误不当作版本未发布，也不通过关闭认证或添加长期 token 绕过。

维护者在真实 `.tgz` 安装验收后，可另行批准将 GitHub 预发布转为正式 Release；只有 npm 已成功发布且获得另行批准时才提升 npm `latest`。两者互相独立，工作流不自动提升。旧版不识别新增 Session 账号路由，切换 dist-tag 不等于已安装实例或会话数据自动回退。

本候选版说明见 [Release notes](docs/releases/0.3.10-dsh-0.3.0-rc.5.md)。原 `0.3.6` 候选在 npm 12 打包校验阶段失败，`0.3.7` 在 npm 发布授权阶段失败；`0.3.8` 将 GitHub 安装包从 npm 发布授权中独立出来。CI 与发布固定使用 npm `12.2.2` 并校验真实 tarball；旧 tag 不会移动，新的候选需使用新版本和新 tag。

原发布流程和回退策略见 [发布方案](docs/plans/2026-11-17-release-implementation-plan.md)；其中 `0.3.6` 是历史候选，当前发版不得直接复用其 tag 命令。

## 版本号规则

版本采用 `<插件核心版本>-dsh-<最近一次验证所基于的 DSH 版本>`，例如 `0.3.10-dsh-0.3.0-rc.5`。`-dsh-` 后缀只表示验证基准，不代表最低支持版本；实际安装兼容范围由 `package.json` 的 `engines.dsh` 声明。tag 应为包版本加 `v` 前缀，例如 `v0.3.10-dsh-0.3.0-rc.5`。名称含预发布后缀，npm 默认安装渠道由 `next` / `latest` 决定，与 GitHub Release 状态独立。

MIT
