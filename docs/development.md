# GSCombat 开发指南

[返回玩家 README](../README.md) · [English](development.en.md) ·
[架构总览](architecture.md) · [架构决策](adr) · [腾讯云部署](deployment/tencent-cloud.md)

本文面向参与 GSCombat 开发和内容维护的贡献者。玩家使用说明、产品能力和计算边界请阅读仓库根目录的
[README](../README.md)。

## 技术栈

- TypeScript 6、pnpm workspace 与 Turborepo；
- Next.js 网站和 Taro 微信小程序；
- Fastify API、TypeBox 领域与 HTTP 契约；
- 固定版本的只读 SQLite 游戏数据；
- SQLite 用户工作空间与可选邀请码同步；
- Vitest 系统、集成与单元测试。

要求 Node.js 22+、pnpm 11.15.1。

生产镜像使用 Node 22。2026-10-08 复审发现本机 Node 26 的全局 Web Storage 与 Web 测试环境冲突；
在该版本运行 Web 测试时，临时使用 `NODE_OPTIONS=--no-experimental-webstorage pnpm --filter @gscombat/web test`。
这不是浏览器端故障；统一运行版本与测试环境的待办见[ARCH-018](plans/2026-10-08-architecture-review.md#arch-018运行版本与验证可复现性)。

## 仓库结构

```text
apps/
├── api/          Fastify API、邀请码会话、SQLite 工作空间、展示柜导入
├── web/          Next.js 网站
└── mini/         Taro 微信小程序
packages/
├── analyzer/     场景编排、效果解析、指标求值与反事实收益分析
├── calculator/   与角色无关的类型化伤害和特殊反应流水线
├── content/      characters / weapons / artifacts / rules 等语义内容
├── contracts/    TypeBox 请求、响应和领域契约
└── game-data/    固定版本、只读的游戏数据 SQLite 快照
docs/
├── adr/          已确认的架构决策
├── deployment/   部署与运维说明
└── plans/        功能设计与实施计划
openspec/         重大变更的行为规格、设计与任务
```

小程序目前为暂停计算的应用壳。各目录的实际职责、求值链路、前后台语义、缓存边界与当前风险见
[架构总览](architecture.md)及[问题台账](plans/2026-10-08-architecture-review.md)。

角色动作、固有天赋、命座和辅助指标放在
`packages/content/src/characters/<character>/`。武器与圣遗物效果分别属于 `weapons/` 和 `artifacts/`，队伍规则
属于 `rules/`。`calculator` 不导入任何角色或装备内容；角色和队伍语义由 `content` 声明，`analyzer` 负责把场景、
效果和计算流水线组合起来。

## OpenSpec 变更管理

项目选择性使用 OpenSpec。修改计算语义、HTTP/TypeBox 契约、工作空间兼容性、数据迁移、安全规则，或者同时
影响三个及以上 `apps/*` / `packages/*` workspace 的功能，实施前必须建立 OpenSpec change。角色或装备内容如果
引入新的通用乘区、效果阶段、反应类型或共享规则，也属于重大变更。

符合现有类型化模型的普通角色、武器和圣遗物声明，不改变 Schema 和行为语义的固定数据刷新，生成资产、文案和
范围明确的小修复默认不建立 change。纯重构可以建立 proposal、design 和 tasks，但应设置 `skip_specs: true`，不伪造
行为需求。

本机安装 OpenSpec CLI 后，可通过以下命令检查 active changes 和配置：

```bash
openspec list
openspec context
openspec validate --all
```

Agent 的强制触发规则见根目录 [`AGENTS.md`](../AGENTS.md)，完整决策见
[ADR-0019](adr/0019-adopt-selective-openspec-change-management.md)。OpenSpec 不替代 `docs/adr/`；长期有效的架构选择仍应单独记录。

治理文档各自只有一个主要职责：

| 位置 | 职责 |
|---|---|
| [`AGENTS.md`](../AGENTS.md) | Agent 在实现前必须执行的入口规则 |
| [`openspec/config.yaml`](../openspec/config.yaml) | 所有 change 共享的项目背景、产物规则和 apply/archive 约束 |
| [`openspec/specs/`](../openspec/specs) | 当前可观察行为基线 |
| [`openspec/changes/`](../openspec/changes) | 单次变更的 proposal、delta、design、tasks 与验证状态 |
| [`docs/adr/`](adr/README.md) | 长期架构选择的背景、备选方案和后果 |
| `docs/plans/` | 历史设计与执行上下文，不表示当前 change 状态 |

当前基线规格覆盖[核心动作结果](../openspec/specs/analysis/core-action-results/spec.md)、
[动作语义](../openspec/specs/analysis/action-semantics/spec.md)、
[Build 持久化](../openspec/specs/workspace/build-persistence/spec.md)、
[Content 作者契约](../openspec/specs/content/authoring-contract/spec.md)和
[公开入口](../openspec/specs/architecture/public-entrypoints/spec.md)。现有 ADR 的迁移状态与实时实现证据见
[治理迁移台账](../openspec/governance-migration-map.md)。

## 本地开发

### Catalog 维护

实体目录声明名称、指标和参数；Content `catalog/index.ts` 决定维护中的展示模型，
`catalog/response.ts` 统一生成 `CatalogResponse`。API `serializers/catalog.ts` 和 Web `lib/catalog.ts`
仅调用 `@gscombat/content/catalog` 的工厂，不各自新增一份字段映射。
该入口用于服务端/构建时，客户端组件接收数据，不直接导入该入口或 Content 根。

新增展示参数时同时检查共享响应 Schema，特别是嵌套数组与可选字段；已有字段如
`minimumSourceConstellationByValue` 必须通过真实 HTTP 保留。使用既有声明推导，不在 UI 按角色 ID 重写门槛。
新增字段的兼容性、参数省略、嵌套对象隔离与真实三层输出需验证；根导出仍兼容，不必全量改写旧消费者。
没有新展示快照或生成命令。具体边界见 [ADR-0026](adr/0026-share-server-side-catalog-projection.md)，
实施证据见 [ARCH-007 记录](../openspec/changes/unify-catalog-projection/implementation-progress.md)。

### 武器规则维护

武器默认准备和必要选项属于 `packages/content/src/weapons/<weapon>/`，不要在 Web 或比较器增加武器 ID 分支。
`combat/weapon-choices.ts` 校验声明，Analyzer 的 `effects/weapon-state.ts` 将同一声明投影为选项；
实际装备、完整比较和单行比较共用资格解析。附魔后的有效元素与角色本体元素不可混为一谈。
能力只声明可核验来源及对象；治疗能力不等于直接输出治疗数值，独立追加伤害不计也不能删除合法能力。

确认规则与逐项实现证据见[本轮审计](../openspec/changes/implement-reviewed-weapon-default-rules/audit.md)。
新增规则先维护实体、必要能力和 coverage，再运行 `pnpm --filter @gscombat/content registries:generate`。
回归优先证明同武器同配置零收益、完整/单候选一致及来源隔离，不只断言总伤害增加。
只有明确命中时间才能判断短窗口消耗/重触发；无间隔信息的聚合多击按仅首击享受消耗效果处理，不虚构帧数。

首次安装并构建：

```bash
pnpm install --frozen-lockfile
pnpm build
```

普通开发分别启动 API 和网站：

```bash
pnpm --filter @gscombat/api dev
pnpm --filter @gscombat/web dev
```

访问 `http://127.0.0.1:3200`。网站通过 `/api/backend/*` 代理到默认的
`http://127.0.0.1:3001`；可用 `API_BASE_URL` 覆盖 API 地址。

## 测试可选的云端工作空间

不配置邀请码时，网站使用浏览器本地存储。测试邀请码同步需要创建本地工作空间：

```bash
mkdir -p runtime/workspace
export WORKSPACE_DATA_PATH="$PWD/runtime/workspace/workspaces.sqlite"
export INVITE_TOKEN_SECRET="$(openssl rand -base64 48)"
pnpm --filter @gscombat/api invite -- create local
```

保留这些环境变量后再启动 API。邀请码只显示一次，不应写入源码、日志或提交到仓库。

以上随机生成仅用于首次创建本地工作区；再次使用已有库时沿用原密钥，不要重新生成，否则旧邀请码及会话会失效。
开发/测试 API 缺省可用开发密钥和内存库；管理邀请码的命令始终要求显式有效密钥和文件型工作区。
`NODE_ENV=production` 的 API 也必须显式提供这两项，拒绝公开默认/示例密钥、空值及内存或 URI 路径；
配置先校验再打开数据库，失败不会创建临时替代库。文件路径允许相对或绝对路径，上级目录需提前创建。

## Content 声明维护

Content 使用“实体自有声明、构建期静态聚合”模型：

- 角色目录的 `definition.ts` 维护目录中文名、游戏数据 ID、武器类型和特殊动作展示名；
- `combat.ts` 维护动作、指标、固有天赋和角色效果；
- 已迁移角色的 `constellations.ts` 逐阶拥有命座条款及执行声明，`combat.ts` 仅投影回既有求值接口；
- 存在多倍率或易混淆参数时，使用 `evidence.ts` 保存经过审阅的数据映射证据；
- 每个 inventory 中的武器和圣遗物目录包含 `effects.ts`、`coverage.ts` 和 `index.ts`；
- 没有当前核心动作收益的装备导出类型化空效果数组，并在 coverage 条款中说明原因；
- `packages/content/src/registry/*.generated.ts` 由工具生成，禁止手工修改，运行时不扫描文件系统。

新增或移动 Content 实体后运行：

```bash
pnpm --filter @gscombat/content registries:generate
pnpm --filter @gscombat/content registries:check
```

Content 的 `build`、`test` 和 `typecheck` 都会先验证生成注册表的新鲜度。完整决策见
[ADR 0015](adr/0015-generate-content-registries-from-entity-owned-declarations.md)。

### 命座维护与覆盖盘账

命座机制分阶段迁入 [ADR 0027](adr/0027-own-constellation-mechanisms-per-character.md) 的角色自有模型。
未迁移角色仍执行原来的规则，但不得报告已完成逐条审阅。新增/迁移时：

1. 核对 SQLite 六阶普通原文与 `supplements` 升级原文，按来源段拆条款；空参数数组不代表没有效果。
2. 将现有效果、天赋加级和能力交由条款拥有，使用 `projectCombatConstellations` 投影，避免再复制一份公式。
3. 动作内嵌事件、倍率项、辅助项保留原处，通过类型化引用登记归属；审计会检查双向归属和门槛。
4. 未核实的已有执行使用 `unreviewed` 并保留 execution；缺实现用 `unimplemented`，不能用范围外掩盖。
5. 只有确实不影响支持指标或用户明确排除的条款使用 `out_of_scope`，写明原因。用户决定只需维护在条款和变更设计中。

结构归属与语义验收是两步：已有执行迁入条款时先证明完整声明/求值结果等价，再单独记录获批的数值修复。
当前状态见[生成盘账](../openspec/changes/complete-cumulative-constellation-semantics/coverage-inventory.md)，
不能从已有六阶文件或结构审计通过推断某个角色已全部正确。

修复机制时至少核对以下边界，不默认扩充指标或输入：

- 确定是同段基础加值、普通增伤、反应加成、后置加值还是独立事件；外部加值不能被本体倍率再放大。
- 写清来源、受益者与真实前台，分别校验突破、累计命座、类别和准备条件；替换效果只保留已解锁的最高档。
- 命座专属指标声明最低阶，并验证列表筛选及服务端拒绝。已解锁的追加段仍须独立校验门槛和事件身份。
- 辅助展示优先引用实际执行效果，共用来源最终属性和资格。现有引用只支持已校验的目标/语义组合；遇到不支持的
  HP/DEF 换算或辅助语义，先提审最小扩展，不另写第二份公式，也不把辅助指标临时伪装成伤害事件。
- 有次数限制时区分“每次命中”与“每次动作/资源消耗”；当前指标从满额开始不代表能预支后续触发补充。
- 用少量真实库系统/集成场景验证低命、解锁阶、C6、前后台及合计边界；改总值断言前先解释语义差异。

结果缺项提示复用同一覆盖投影，只筛选当前计算角色/形态已经解锁的`unimplemented`和`unreviewed`，
不扫描队友、不混入明确范围外条款，不额外执行伤害分析或为每个装备候选重复查询。提示属于静态覆盖说明，
不代表该条一定影响当前指标；主结果继续保留。完整原文按需读取，不进入首页Catalog。

自动取值使用动作的 `preparedParameters`，只支持来源去重计数或有限门槛档位；它们不能放进玩家
`scenarioParameters`、不能请求覆盖。此前上场的能力准备不改变真实前台，不得借此计算全队前台属性。
同一事实用于属性效果时复用同一 selector，不能在动作和 C4 一类效果里各自维护人数。

已有手填参数可用`effectiveWhen`复用有限来源/能力及最低月兆门槛：先校验所有输入和依赖上限，
再将不满足条件的当前生效值置0，不能修改保存值或靠资格不足接受非法输入。声明的各命座范围均须允许0，
求值必须有真实队伍上下文；门槛不进入玩家Catalog。`action_parameter_lookup`只允许本人动作的生命百分比、
双暴或精通，精通同时进入来源快照与主指标，不另加局部固有项；已解析参数仅传给原计算角色，不能串给队友。

提供团队天赋加级的角色声明 `teamTalentLevelBonuses`，所有消费者通过共享有效等级入口读取。
仅来源本人受益的加级使用同一声明的 `recipientSourceRelation: "source"`；省略该字段仍按原来的团队范围，
不能因复用这个入口把自身加级分享给队友。契约、覆盖响应与审计均保留这一限制。
保存等级不变；本人命座、团队加级各计一次并封顶15；固定被动/命座值不随之升级。新参数消费者必须
传入真实来源和队伍，不能只给伤害侧加级。已迁入事件的旧自动效果ID用 `legacyAutomaticEffectIds`
明确兼容并清除旧选择，不保留伪零值效果，也不借此接受其他未知ID。

直接特殊反应事件可用 `damageCategory: "independent"` 排除父动作的战技/攻击类别效果，倍率引用仍保持原来源。
这是当前的最小入口，不支持普通事件、加权反应或任意技能槽覆盖。未声明时沿用动作身份。
能力内的 `triggerCapability.present: false` 仅允许星伤能力查询全队星超导/星扩散的反应资格；缺少真实前台或
数据上下文不作否定证明，不允许任意能力依赖取反。分支事实继续留在角色目录，不新增角色专用求值器。

伤害事件的 `minimumMoonsignLevel` 可选初辉或满辉，由实际队伍统一推导；不足时不生成整段事件，外部固定
加值也不能单独留下。省略字段保留旧行为，不能拿该字段代替雷暴云等反应能力条件。
战技施放能力仅在原文明确固定冷却时使用 `skillCast.ignoreExternalCooldownModifiers: true`，跳过外部
减冷却和重置，但保留角色自身的 `cooldownMultiplier`；它只影响装备叠层的施放机会，不增加伤害段数。
有限固定返还使用`skillCast.cooldownReductionUses`限制本次准备窗口的使用次数，必须为正安全整数且同声明有正数
`cooldownReductionSeconds`；用完后恢复自然冷却，不能凭有限返还无限续满层数。省略上限保持旧声明行为。
五郎C1还须其他已知真实前台本人具有岩伤能力，后台队友不能代触发；九条C1默认天狗咒雷准备。两者只返还一次，
不推演重复触发、操作次数或额外伤害，继续由各角色命座拥有声明、共享机会查询和原只读消费解释。

事件本体倍率的`source_final_attack_bonus`只使用本人最终攻击与声明的上限/突破门槛，在原逐段求值时
作用于自身系数，不放大C1等外部基础加值。`requiredActiveEffectIds`可复用同角色已选互斥形态效果；
必须通过原来源与资格检查，不匹配时不生成整段事件。它不是任意条件表达式，不自动替玩家切形态，
不新建属性或形态状态系统；覆盖合同及审计必须同步保留这两个可选声明。

`target: "baseDamageFlat"`的效果用同级`hitQuota`字段声明次数语义，
不使用时间清除窗口模拟次数。每次所选单目标指标从完整额度开始；本体和追加段合流后按合格命中扣除，
来源Build、共享增益组及受益者分别隔离，装备候选之间不共享余量。同一增益的技能类别投影必须共用`groupId`。
命座免扣使用`nonConsuming`并登记`effect_hit_quota_exemption`归属；免扣不是恢复已耗尽的额度。
只在额度边界切分聚合命中，保留超额命中的原始伤害及实际来源轨迹，不模拟跨动作或多目标消耗。
实例和验证见[单指标额度记录](../openspec/changes/complete-cumulative-constellation-semantics/review-hit-quotas.md)。

先构建 `game-data`、`content` 与 `analyzer`，然后生成全量离线盘账：

```bash
pnpm --filter @gscombat/analyzer audit:constellations
pnpm --filter @gscombat/analyzer audit:constellations --json
```

命令可用 `--output <path>` 保存生成报告。缺少原文或引用错误使命令失败；待审阅/未实现会显式列出但不伪装成
结构错误。按需原文和静态缺项提示已接入本地实现。运行时解释观察主伤害结果的正式效果判定、天赋读取与事件门槛；
只在最终编译记录事件拒绝、正式结算后确认参与，不能把候选检查通过当作已应用。命座替换旧段不证明替代段必然触发。
倍率项同时核对原门槛和实际消费的伤害部件，覆盖普通、混合及独立特殊反应；不能把预备解析或其他部件命中当作本项应用。
伤害指标引用使用正式入口已校验的指标身份；输入范围引用记录原解析选中的命座档位、输入值门槛及有效资格，
不把高阶替换、未选值或资格失败标成应用。这里解释输入校验与默认取值，后续效果调整参数另归效果引用；
自动准备参数复用原循环的资格及最后命中档位，被覆盖与条件不满足分别解释；仅说明动作准备阶段的采用值，
不代表每个伤害段都使用。来源属性的间接路径只按下述实际消费记录解释，不能只凭准备完成宣称已经造成伤害。
不改变公式、不重算队伍，也不为装备候选重复收集。零伤害事件不能把预备效果标成已应用。辅助入口仅在启用观察时
附带`support_execution`解释，记录整体资格、内嵌命座项及真正写入公式的天赋读取；可选加成的条件失败不能压掉
其他已参与项，整体资格失败不能将预备项标已应用；被高阶替换的原参数也不算实际读取。零贡献/封顶不能反推未生效。
直接辅助效果引用、受疗/护盾强效及指标直接引用的治疗/护盾能力记录原判定，不能把受益者当作命座来源。
辅助本地来源面板只在公式实际使用对应属性后记录效果，未使用属性不标生效；被共享快照替换的预备面板不参与解释。
效果内命座加值同时验证原取值与所属效果消费；零点数/封顶仍可参与，整体辅助资格失败不得标应用，队友加值不归当前角色。
附魔沿原窗口准备分支和最终伤害结果中的转换身份解释；后台/未知前台及无有效命中不能凭准备窗口标应用。
次数豁免记录正式命中合并后的额度分配，原预备结算不收集；可用额度内免扣与已耗尽分别说明，辅助单次加值不执行扣次。
可选状态以正式准备后的选择集合为准，必须关联同条款明确依赖它的本人来源效果，不能单凭勾选标应用。
验证未选择、其他前置条件失败、无适用反应、空事件及来源隔离。只有完整的主结果读记录能证明未查过某天赋槽或能力。
新增读取路径须经过原天赋等级解析与能力候选入口；同类候选在资格筛选前记录。只读过但无采用证明（如诺艾尔C1替换治疗概率）
仍为未接通。无完整记录的内部入口不能据空集合排除，不为解释追加查询。辅助公式按实际来源属性识别无关面板效果。
共享来源属性 Map 可附带请求内、不可枚举的只读依赖记录：沿原生命、攻击、防御、精通及面板暴击率求值保留实际来源，
分享前后分开。主结果真正使用该属性或读取它的效果后才回溯，不能将其他预备属性、被拒绝效果或装备候选标为已应用。
效果天赋参数的原解析结果按效果ID、实际来源和天赋槽记录；只有所属效果或其属性进入主结果才消费，不能提前合入已应用天赋。
复用原缓存，不追加数值求值、数据库读取或资格查询；零值与封顶仍是合法消费。其他尚未接通的消费路径
必须明确标注，不以静态 `implemented` 代替。
装备叠层观察只沿原有界机会查询的实际取值分支收集：最大值平局取第一个证明，冷却修正按原去重规则，
重置只在原分支实际读取后记录。必须等对应装备效果或其来源属性被主结果消费，不把资格通过当应用。
机会冷却的原有效天赋读取只随获选分支传播，独立命中证明胜出时不消费落选的冷却读取；附魔持续时间的天赋读取只随实际使用的窗口消费。
两者复用已有解析结果，不增加查询；“参与读取”不代表该等级使冷却、持续时间或伤害数值必然改变。
来源本人属性的原候选筛选因未启用而拒绝时，随只读观察携带已有目标类型，不追加声明查询；
仍由实际使用的属性判断条件不满足或指标不相关，不自动启用状态，也不覆盖其他路径已经证明的应用。
验证观察开关前后旧输出及参数/能力/来源快照查询次数一致，并覆盖未装备、前后台拒绝、队友装备来源和比较候选隔离。
直接装备触发资格保留原存在性判定的首个证据及原查询已取得的嵌套前置证明，不将不存在性当正向来源。
多命中类别按原顺序取足以满足下限的证明，包含原查询实际采用的下落能力；未采用的替代能力不冒充贡献者。
依赖只随原查询返回，不额外调用能力、数据库或来源属性求值。真实场景验证白术C2/水仙的多类别聚合、
哥伦比娅C1护盾/尘世之锁的反应转换及元素对手，并检查观察开关两侧数值和查询次数一致。
验证珐露珊C6持续战技→千岩的累计门槛、已知/未知前台、未消费攻击的辅助指标和武器/套装候选隔离。
共鸣的能力证明复用双岩原护盾查询，在正式结果实际使用增伤/抗性区后消费，不新增资格查询。
验证北斗C1累计解锁、多个盾来源的首个证明、显式有盾/月笼替代、后台受益者、特殊反应未用普通增伤、
零命中及装备候选隔离；开关解释前后旧结果字段与查询次数必须一致。
角色效果沿原生命周期查询记录证明，并随正式效果/来源属性消费；伤害段的资格证明必须关联有效命中。
自动准备保留最后采用档位或合格计数，只有参数被有效事件、倍率部件或已使用效果读取后才消费能力证明；
来源快照只传递实际采用效果的参数读取。辅助治疗/护盾查询要选准指标声明的能力ID，保留其原嵌套证明，
整体资格失败不能将局部通过标为应用。成组集成覆盖魈C6事件、角色效果、温迪/丝柯克准备、白术C2及哥伦比娅C1，
并验证被覆盖/未消费准备、来源快照、当前来源隔离及装备候选不收集；原结果与查询次数保持一致。
正式入口已核验的指标/动作身份可证明直接公式边界：治疗公式不结算伤害事件/倍率，伤害结果不使用其他辅助公式项；
条款自身已声明的额外伤害事件/同段伤害追加效果在辅助公式中同样无关；这不能扩成排除所有增伤、属性或加值引用。
正式辅助公式已知时，可用原角色读取中已有的效果类型排除未被公式显式引用的伤害/反应效果；非治疗公式不消费受疗加成。
同条款的状态只有全部消费者均已证明无关时才一并排除。显式标量引用、实际属性消费及未知依赖不受这种范围判断覆盖。
没有本地属性倍率的标量应完成空属性集合的预备面板观察，不能因共享引用返回一个预备值就跳过排除；
显式引用实际使用的间接属性和天赋仍优先报告应用。空集合不再查询效果目标，数值与原查询次数保持不变。
没有逐事件观察也不妨碍排除其他动作引用。不能把这种明确无关标成“尚未接通”，也不能反过来将未知能力消费一律判为无关。
正式伤害结果已确认事件集合为空时，未消费的准备项应说明没有伤害段可结算，同时保留具体事件拒绝原因。
数值为0不等于空事件；缺少正式结果证明的内部入口仍保留未接通，不为说明追加查询。
辅助动作参数复用原解析观察，并以实际公式操作数及整体条件决定应用。验证芙宁娜气氛值C0/C1/C6、手填范围、
合法零值/封顶、未使用操作数和整体拒绝；解释开关前后全部旧字段、数据库/能力/来源属性查询次数必须一致。
辅助正式入口已核验的动作身份只用于排除明确属于其他动作的参数；已有解析观察优先，同动作缺证据或动作身份未知
仍保留未接通，不能为解释再查询或解析一次动作。
特殊反应的正式属性过滤应记录不适用目标的排除原因，不能把普通增伤重新加进公式以消除未接通提示；
混合指标中的实际消费证明优先，加权参与者必须使用自己的受益身份，不额外查询。
整体任务仍未完成，离线审计不证明生产已部署。
附魔共用普攻、重击、下落三种显式事件标记：只允许合格武器与真实前台，不改写固有元素攻击；领域来源和命座均校验，
同一事件存在冲突附魔时仍拒绝请求，不自行选择优先级。
具体实施进度见
[命座系统任务](../openspec/changes/complete-cumulative-constellation-semantics/tasks.md)。

## 计算链路约束

- 正式计算只经过一条权威场景指标链路；
- 角色配置、队友、敌人和 Buff 必须显式进入场景；
- 角色和装备只声明向哪个类型化阶段添加什么，通用计算器不写角色特判；
- 武器对比和词条收益使用同一场景的反事实重算，不维护第二套近似公式；
- 辅助指标与伤害指标共享可解释公式结构，但不强行进入伤害专属的武器和词条比较；
- 辅助来源属性同样接收合格队友的生命增益，并在生命转攻击/精通之前结算；不能只更新伤害面板，也不能重复叠加来源自身增益；
- 动作的 `fieldPresence: any` 允许本人或队友作为真实前台，不取消效果的前后台限制；后台指标未指定前台时不得猜测受益者；
- 临时来源面板和多人反应参与者沿用同一个真实前台；来源自有手选项按来源归属筛选，不能把当前主角色当作所有选项的来源。顶层非法选择仍须拒绝；
- `statCaptureFieldPresence` 只是经审阅的取面板身份，不是所有效果均可锁定的历史状态。不能靠增加这个字段宣称锁面板完整支持；
- 保留前台属性Buff须双向显式声明：效果的`recipientSnapshotStat`与动作的`snapshotStats`匹配，且`statCaptureFieldPresence: on_field`。当前仅支持攻击及元素增伤，前者只允许攻击百分比/固定攻击效果，后者只允许限定元素的增伤；不扩大到双暴/精通/固定伤害，也不让其他来源借用当前动作快照；
- 共享生命比例只描述真实前台，未知后台生命不推断。受疗加成由受益者统一读取，与来源治疗加成相加，不在各治疗指标重复应用；
- 来源攻击转换默认使用分享前快照；需要分享后结果时显式声明，禁止回灌攻击分享。辅助标量封顶后加值引用执行效果，不另写一份常数；
- 父加值通过`sourceAttackSnapshotEffectIds`明确引用来源自身状态时，父资格按原动作受益者校验，自身状态仍按来源校验；两者必须同源且保留同一真实前台。普通父依赖不改变受益者，不能用快照准备绕过门槛；
- 元素普攻增伤辅助可引用同范围的正式`damageBonus`效果及其`final_hp`换算；来源生命、系数、前台资格与突破门槛共用，不能在辅助侧复制公式。来源生命快照保留手选HP状态、合格队友生命和双水，主角色已有共鸣不重复加入；
- 来源生命转攻击／防御可供后续转精通读取，需保留月兆、父选项与来源绑定；自身装备只能进入快照一次。精通辅助加值同样引用正式效果，不能与伤害页分别维护倍率；
- 支持指标的生命转队友攻击／防御／精通同样复用来源生命快照，并按真实前台筛选；不可只修伤害面板而漏掉治疗或辅助加值。不得借此把分享后攻击再次送入比例分享；
- `recipient_on_field` 只认实际前台。互斥效果声明 `only_eligible_variant` 时仅唯一可达分支自动准备；多个分支由用户选择，伤害和辅助页面都须展示、校验并提交该选择；
- 面板暴击率分享使用 `source_panel_crit_rate` 快照；`critRateScope: hit` 和动作/元素限定暴击不进入该快照，比例分享也不递归回流。伤害与辅助来源共用准备入口，没有消费者时不生成这一额外快照；
- `talent_cooldown_multiplier` 只影响有界施放机会，不改变伤害段数；所依赖的来源准备选项须在队友指标中可选择，不能只在来源自己的普攻界面显示；
- `geo_construct` 由具体角色/元素形态声明岩创造物生成能力，复用现有提供者与生命周期查询；岩元素身份本身不是创造物证据，也不由此推断护盾、数量或存续时序；
- `action_parameter_lookup` 仅将角色自身明确动作的既有手选整数参数映射为 `hpPercent`／`critRate`／`critDamage`。查表须覆盖全部合法值，复用已校验参数；最终生命与生命转攻击使用同一份结果，命中特定暴击不进入面板分享，追加事件不继承父动作限定双暴。不另设开关或在共享层写角色分支；
- 当前输出是核心动作期望结果，不应包装为完整循环 DPS。
- 独立治疗倍率使用指标自有 `sourceHealingMultipliers`，不混入治疗/受疗加成池；按队伍人数排序的分支声明元素优先级及精确名次，命座分支仍需执行引用归属。零人数不排名，门槛不满足回到倍率1，来源值与受益者值各计一次，缺血量封顶最后执行。
- 命座将标量固定贡献“提高至”某值时使用 `flatConstellationOverrides`，只取最高已解锁阶，不与原值或低阶累加，并登记命座执行引用。治疗概率与成功单次治疗量分别维护，通过同一个 `sourceHealingCapabilityId` 校验真实来源前台；不能把后台面板可计算误当作治疗已触发。

相关架构决策见 [`docs/adr`](adr)，特别是
[ADR 0014](adr/0014-use-one-authoritative-scenario-metric-evaluation-path.md)。

## 验证

### 输入错误与故障诊断

Analyzer 调用方按包根导出的 `AnalysisInputError` 及 code 识别用户输入拒绝，不向领域附加 HTTP statusCode。
声明/固定数据/引擎故障保留内部 Error。API 复用 `ApiErrorResponseSchema`，统一输出 `{ code, message }`；
输入 400、版本冲突 409、比较容量 429、预算/关闭 503、连接可写时取消 499，未知故障 500。
原有会话/工作区业务码与成功体保持兼容。错误字段的变化记录于
[ADR-0025](adr/0025-separate-domain-input-errors-from-http-failures.md)。

排障先获取响应 `X-Request-Id`（500 提示中也包含），在 API stderr JSON 诊断中按该编号查找。
部分套装失败用 requestId → computationId/candidateId 关联候选诊断；合并请求各有自己的请求编号。
不记录 UID、邀请码、Cookie、Authorization、Build 内容、完整任务键或异常原文，也不要为排错开启全量请求日志。
Enka 不存在/暂不可用/超时/其他外部故障分别为 404/503/504/502；内部归一化故障仍为 500。

套装必须在候选求值前校验显式选择；合法基准内部生成候选失败仍返回不完整结果，不能改成用户 400 或零收益。
辅助指标读取后端可用 message，非 JSON/无合法 message 时显示 HTTP 状态。验收命令及范围见
[实施记录](../openspec/changes/normalize-api-domain-errors/implementation-progress.md)。

### 性能复用边界

套装比较使用内部临时件数覆盖，不改写保存的五件圣遗物。四星部位主词条取快照四星16级值，副词条不变；
两件枚举10种、四件枚举5种部位，正式求值取最大并返回 `fourStarSlots`。主词条变体在同一准备生命周期内
按原Build及必要件数缓存，相同实际属性分配去重；不同套装复用变体基础面板但重算派生效果。
五星不枚举。候选计数仍按套装方案，不能将一次候选求值等同于一次伤害求值。所有 Analyzer 件数消费者必须调用
`getArtifactSetCounts` / `countArtifactSet`，不要直接按 `build.artifacts[].setId` 统计有效套装。
详情见 [ADR 0024](adr/0024-use-bounded-deferred-equipment-comparisons.md)。

2＋2 类别由 Content 的 `artifact-comparison-groups.ts` 维护，每类一对不同真实代表套装；求值前核对
二件效果的数值、条件和来源语义一致，不动态枚举跨类别或真实套装排列组合。
暴击调配是仅限四件套候选的理论干预：在正式求值器取得每事件最终双暴后，按同事件、同角色实际基准
扣除原有溢出，只将新增溢出按 1∶2 调配。观察基准与求值共用一次遍历，不重新生成核心收益报告；
多人反应只修改装备者的输入，仍由原公式计算全队期望，不直接修改最终伤害或队友贡献。

新 Web 先请求 `/v1/analysis/core`，再独立请求 `/v1/analysis/weapons` 和
`/v1/analysis/artifact-loadouts`；必要条件更新使用 `/v1/analysis/artifact-loadouts/candidate`。
各比较请求提交完整场景及核心报告的 `computationId`，不是只凭标识读缓存。旧完整分析与单武器接口继续兼容。
构建 Web 时设置 `NEXT_PUBLIC_DEFERRED_EQUIPMENT=false` 可回退原武器加载流程并隐藏套装比较。
短期缓存、排队和批次预算集中在 API 的 `comparison-scheduler.ts`；不是持久后台任务服务。

套装请求的 `selectedCandidateId` 仅控制指定四件套展示，与修改条件对象的 `candidateId` 分离。
响应中 `results` 始终是默认榜单，`selectedCandidate` 是额外指定结果；Web按ID去重，不能让指定项
挤占较低两档。选择ID参与请求合并身份，但不参与基准或候选数值缓存键；切换缓存内选择不新增求值。
场景、选择和清除均使用请求取消及身份校验，旧响应不能恢复已取消的选择。

固定效果声明可建立模块级只读索引；用户 Build 的裸属性只在单次分析或同一有界比较会话内按不可变对象身份和元素复用，
绑定当前 GameData 实例及完整场景。HP/ATK/DEF/EM 可以共用同一场景变体的来源准备，不能把上一把候选武器的
最终队友面板沿用到下一把。具体边界见 [ADR 0021](adr/0021-use-stateless-incremental-weapon-comparison.md)。

性能重构必须对当前工作树而非过时 HEAD 做完整输出差分。使用公开内置场景和相同 SQLite 快照，
预热后交替计时；Profiler/调用计数与耗时测量分开，不与测试或构建并行。不能通过删除轨迹、减少候选或
修改期望值换取性能。可复现探针和本次证据见
[准备复用变更](../openspec/changes/optimize-scenario-preparation-reuse/)。

### 仓库门禁

提交前至少运行：

```bash
pnpm typecheck
pnpm test
pnpm build
```

项目优先使用跨真实包边界、SQLite、HTTP 路由与完整场景的系统和集成测试。角色内容测试主要验证声明能够通过
通用流水线真实注入，避免在测试中复制一套角色公式。

Content 或数据更新还应运行对应包的完整测试；涉及展示柜时验证真实生成元数据，涉及网站行为时验证完整工作空间流程。

## 更新 README 截图

README 的计算结果与提升对比截图使用干净浏览器上下文和内置雷神国家队生成，不读取开发者的浏览器配置、UID
或邀请码。队伍配置总览图 `docs/images/team-configuration.webp` 单独维护，不会被脚本覆盖。确保本机已经安装
Google Chrome 和 `cwebp`，然后运行：

```bash
pnpm --filter @gscombat/web screenshots:readme
```

默认从 `https://gscombat.online` 截图；需要验证本地界面时可设置 `README_SCREENSHOT_BASE_URL`。生成的两张结果图
写入 `docs/images/`。提交前必须逐张检查裁切、清晰度、演示 Buff 和敏感信息。

## 游戏数据更新

运行时不会向静态游戏数据 API 发请求。`@gscombat/game-data` 使用固定上游提交、SHA-256 校验和只读 SQLite
快照。更新前应确认上游正式数据已经合入，再生成新版本快照、刷新装备清单、展示柜元数据和视觉资源，并运行完整
注册表与集成测试。

详细命令与数据模型见 [`packages/game-data/README.md`](../packages/game-data/README.md)。资料来源和固定版本记录见
[外部资料与致谢](third-party-sources.md)。

## 审计接口

开发环境可以通过下列 API 检查数据与声明覆盖：

- `GET /v1/game-data/status`
- `GET /v1/combat-coverage`
- `GET /v1/combat-authoring/audit`
- `GET /v1/characters/:characterId/constellations`：按需返回单角色六阶原文、来源与覆盖；`constellation` 为 0～6，默认 0；旅行者必填 `travelerElement`，其他角色不得填写。

网站开发服务器使用 `/api/backend/*` 转发这些请求。

## 部署

生产环境使用 Docker Compose 运行 API、Web 与 Caddy。必须配置强随机 `INVITE_TOKEN_SECRET`，并在每次部署前备份
`runtime/workspace/workspaces.sqlite`。部署过程不得覆盖用户工作空间。

域名、HTTPS、构建、健康检查和回滚步骤见[腾讯云部署说明](deployment/tencent-cloud.md)。

## 许可与第三方资料

原创代码按 [GNU Affero General Public License v3.0](../LICENSE) 发布。通过网络向用户提供修改版服务时，
AGPL-3.0 要求向服务用户提供对应源代码。第三方游戏数据、图片、文本、商标和依赖仍遵循各自权利与许可。

在新增数据源、图片来源或外部实现参考时，同步更新
[外部资料与致谢](third-party-sources.md)及其英文版。
