# RFC: 账号私有的补充模型描述

- 状态：设计提案，待维护者讨论；没有功能实现。
- 关联：[#20](https://github.com/JacobCodeShow/dsh-github-copilot-accounts/issues/20)。
- 相关但不关闭：[#8](https://github.com/JacobCodeShow/dsh-github-copilot-accounts/issues/8)。
- 源码观察基线：`d1287af5955d8fd58013e168f4c8b5ceb98bbb9c`。

## 定位与前置决策

`CONTEXT.md` 明确不做数据级目录补丁，也不实现 GitHub 协议。本 RFC 请求讨论一个新的、可选的公开扩展边界：账号获得新 ID、runtime 已实现协议时，用可信元数据构造账号私有描述。它不声称现有行为有 bug，也不改变当前项目契约。

在维护者批准前，不添加运行代码、不改变 Models 设置语义、不补丁安装包。如果 DSH 公开 compiler/adapter 不支持补充描述，应先准备最小上游接口提案；不能用插件私有实现绕过原生验证。下述接口名称和模块划分都是设计示意，不是现存 API。

## Summary

拟在现有 Accounts 账号路由之上增加账号私有的补充模型目录。账号获得 SDK 尚未收录的新模型时，只要可信 metadata 足够且运行时已有对应协议实现，就可构建描述并在用户选择后用于原生 picker 和请求。

不同账号的授权、模型能力和 picker 仍隔离；不会把账号模型并集注入全局 SDK。复用已有原生编译 / 请求 / Session 边界，不建设另一套认证或任意 endpoint 机制。

## 当前基线

固定源码提交：`d1287af5955d8fd58013e168f4c8b5ceb98bbb9c`。

- 已有按 slot 隔离的路由、账号请求绑定和原生 model picker 接入。
- `account-adapter.mjs` 以原生目录为基础并按 `availableModelIds` 过滤，因此未知 ID 没有可用描述。
- `account-profile.mjs` 使用隔离 Context 调用公开原生编译接口；配置错误时关闭账号 profile，并禁止任意 route-level API / endpoint 和认证头覆盖。
- `account-registry.mjs` 的更新键主要比较 available IDs。
- `installModels()` 只对 ID 序列做签名；描述改变但 ID 相同的情况需要纳入 revision。
- #8 尚未实现此处提出的补充描述能力。

## 拟实现的数据边界

建议由 Host 持有私有账号快照；下列名称只是设计示意，需实现时确定实际 schema：

```ts
type AccountModelSnapshot = {
  schemaVersion: number;
  accountKey: string; // 已有 slot 身份，不按用户名单独关联
  fetchedAt: string;
  revision: string;   // 规范化的模型能力与可用性 fingerprint
  models: NormalizedAccountModel[];
};
```

- 描述缓存只保存经过白名单投影的 id/name/endpoints/capabilities 和必要来源信息；不保存 token、header、cookie、任意响应全量或任意 endpoint URL。
- 不增加可由客户端编辑的 grant 字段。客户端只读公开 DTO：route/model 标识、可用性、必要能力、freshness 和固定诊断。
- 对长度、数量、重复 ID、非法值和 JSON 大小设置有界验证；超界 / 冲突不得覆盖有效快照。
- 使用现有权限受控存储 / 原子写机制；grant 与描述若不能同事务提交，必须以身份 + generation 校验配对读取，不能混用不同代的证据。
- 请求持有不可变账号 / 描述快照，和最新授权校验分开；新版本只影响后续请求。

## 拟新增的模块

### `src/account-model-catalog.mjs`

纯函数与 schema 验证：

1. 将真实账号元数据投影为有限的规范化描述。
2. 根据运行时已经实现的协议清单进行映射；拒绝未知协议。
3. 生成账号补充定义与拒绝原因。
4. 对能力 / 可用性生成稳定 revision；忽略响应顺序，不只比较 ID。
5. 计算账号发现目录、账号有效目录，并保持用户配置选择语义。

示意接口：

```text
normalizeAccountModels(response, trustedSourceContext)
compileSupplementalModels(snapshot, nativeDefinitions, supportedProtocols)
resolveAccountCatalog(nativeDefinitions, supplemental, grant, userPolicy)
```

接口不是承诺已有 DSH API。应通过真实 exported runtime 能力验证，不硬编码私有对象布局作为永久契约。

### `src/account-model-store.mjs`（如现有存储无法容纳时）

按已有稳定账号 key 读写有界快照，校验 generation，提供删除与失效。可与 #8 的刷新协调共用 single-flight、取消和防止账号身份变化的机制；不并行实现一套不同的 OAuth。

## 拟修改的现有边界

### `src/account-profile.mjs`

- 保留原生 compiler 和用户 profile 验证，不能简单跳过 `modelErrors`。
- 为受验证的新 ID 提供一个明确、版本可检测的描述接入路径：优先使用公开扩展接口；若当前 runtime 没有，明确提出 DSH / adapter 的前置小 PR。
- 不能先把未知 ID 交给只认识 SDK 的 compiler 再期望后处理补救；未知 ID 的验证必须由受限 supplement 路径负责，既有已知模型仍由原生 compiler 负责。
- 保持用户显式 `models` / `modelOverrides` 约束。不为支持新模型而放开 route-level API / auth / endpoint。
- metadata 是输出能力，不是用户请求默认预算；保持 `configuredMaxTokens` 的既有含义。

### `src/account-adapter.mjs`

- 由该账号目录提供定义，而不只捕获一次原生 `getModels()`。
- `available()` 使用该账号最新授权、用户选择和兼容描述；保持已有原生 filterModels / 账号 guard 语义。
- 安装签名包含有效模型描述 revision，不仅 ID。
- `resolveModel`、生成、直接 stream、OAuth 刷新后 guard 都检查同账号可用性。
- 协议在模型级解析，支持 SDK 已实现的混合协议；不把整个账号路由强制改成 Responses。
- 保留现有请求上下文、replay、附件、signal、请求头归属和 Session affinity 行为。
- 不修改全局 provider / SDK 目录，不共享会串账号的可变 profiles。

### `src/account-registry.mjs`

- 更新键纳入模型描述 revision / generation。
- 仅通知受影响账号路由；默认账号对应的受管理路由也必须失效。
- 并发配置更新、账号删除 / 禁用时，禁止旧快照重新发布。

### `src/account-profiled-adapter.mjs` / `src/managed-global-adapter.mjs` / Session 目录边界

- 在实现时核对代理是否传播模型 revision、配置变化与账号切换通知。
- Session picker 按实际会话绑定 / 继承账号查询，不能只看当前全局默认。
- 保留 prepared request 的既有账号捕获；不是自动换模型方案。

### Host / UI

- 在已有账号元数据刷新处采集补充描述，不读凭据文件或从客户端接收 endpoint。
- 复用原生 model picker 的目录更新接口；设置页展示“发现但未选用 / 不兼容 / 过期”的固定原因。
- 切换账号后主动清理旧 picker 数据，使用账号 + route + revision 校验异步返回。
- 当前选中模型在目标账号不可用时提示重选，不静默切模型 / 换号。
- 手动刷新若后续实现 PR 不包含，明确依赖 #8；不要在正文声称已有按钮。

## 配置与迁移

1. 不重写已有 settings，不自动为每个账号生成永久的 models 列表。
2. 显式空列表仍表示不选择任何模型；已有 overrides 继续保留，不拿 overrides 新增未知 ID。
3. 未配置目录的兜底仍遵守现有契约，不能借发现操作覆盖用户选择。
4. 功能若需要新增开关，默认采用兼容保守行为；具体名称与启用策略由维护者确认，不能让旧版本误解释为新模型开放。
5. 老 runtime 缺少公开 supplement 能力时报告“不支持补充目录”，已知模型继续按原逻辑工作；没有写安装包 fallback。
6. 撤销 / 禁用 supplement 后，新模型对新请求不可用；不修改历史 Session 记录或自动替换历史模型。

## 拟添加测试（均未执行）

| 组别 | 必须覆盖 |
|---|---|
| 纯目录 | 两账号交集不同；未知 ID + 完整 metadata；同 ID 不同能力；响应乱序 revision 稳定 |
| 协议 | 已支持 Responses 新 ID；混合已实现协议；未实现协议拒绝；不能接受任意 endpoint / auth 头 |
| 元数据 | 缺失字段、非法值、重复冲突 ID、超界响应、旧 schema、revision 变化 |
| 用户选择 | 显式列表、空列表、overrides、缺失目录兜底；发现不改变默认 / Session |
| 权限 | A 允许 B 不允许；空授权；无效 grant；刷新撤权；直接 stream 不能绕过 picker |
| 生命周期 | 删除 / 禁用 / 重新登录；跨 GHE 域同名；配置与刷新竞态；旧账号响应迟到 |
| 缓存 | 同 ID 能力变化；失败保留旧证据并标记 stale；不能串身份 / generation |
| Picker | 固定路由；受管理默认；Session 绑定；切换失效；旧选中不可用提示 |
| 请求 | prepared request 账号 / 描述固定；dispatch 最新权限检查；不扩大 maxTokens 默认预算 |
| 其它路径 | 子代理、自动压缩、Remote、replay 与已有账号继承行为回归 |
| 兼容 | 不支持 supplement 的 runtime 明确降级；已知模型和既有用户设置不受破坏 |

测试使用合成 grant、元数据、LLM 及协议 stub；不触及真实凭据和计费服务。可 stub 到协议 dispatch 以证明调用正确实现，但不能把 stub 测试宣称为真实服务推理成功。

## 测试 / 交付 checklist

- [ ] 确认 DSH 公共描述接入接口；如不足，先准备独立前置 PR。
- [ ] 实现纯目录和账号存储逻辑。
- [ ] 接入现有账号 adapter / registry / refresh 生命周期。
- [ ] 实现 picker 失效与非秘密诊断。
- [ ] 执行新增单测及现有 `npm test`。
- [ ] 仅当后续实现涉及 UI 时执行 `npm run build`，确认打包内容；不在资源不足机器全量构建。
- [ ] 使用两个合成账号完成目录 / dispatch / 越权拒绝验证。
- [ ] 真实客户端视觉 / 交互验收，如不能执行明确列为未验证。
- [ ] 更新 README，解释 discovery、eligibility、selection、protocol support 四层。
- [ ] 最后填写实际 diff、测试结果与剩余限制，再提交 PR；不得照此草稿填写“已完成”。

## 维护者需确认的两个设计点

1. 选择策略继续完全沿用现有 Models 配置，还是增加明确的账号级“选择发现模型”能力？建议先沿用原有配置语义，避免一次 PR 改变用户配置所有权。
2. 当前 DSH 原生编译 / adapter 是否已有完整模型描述的公开扩展接口？建议有则使用；无则前置提交最小接口，不在 Accounts 里复制私有 compiler 或改安装包。
