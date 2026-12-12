# 升级命座辅助 / 后台角色盘点（7 位）

审查日期：2026-10-22。基于工作区当前声明（Git 基点 `93db2a4`，包含本轮尚未提交的通用命座改造）。
范围：Albedo、Diona、Fischl、Mona、Qiqi、Sucrose、Venti，共 **42 条普通原文 + 19 条升级原文**。
前半部分保留首次只读盘点；后附本批已获批的实施记录。首次盘点中的旧行号用于历史定位，当前实现以角色 `constellations.ts` 为准。

## Evidence and interpretation

- 数据：`packages/game-data/snapshots/7.1/game-data.sqlite`，通过 `getCharacterConstellations(id)` 读取普通原文和 `supplements`。
- 普通原文：genshin-db，提交 `49a6544a6c6ae36089cb42fa591fc46f01de8bcf`，路径
  `src/data/ChineseSimplified/constellations/<小写角色名>.json`。
- 升级原文：既有数值源 Genshin Optimizer，提交 `98aafa1f135f086524b611c7d5b5bfb78d98bb6d`，路径
  `libs/gi/dm-localization/assets/locales/chs/char_<CharacterId>_gen.json`。
  原始字节在 `character_constellation_supplement_sources`，完整升级段在 `character_constellation_supplements`；
  14 文件固定哈希见 [补源锁](../../../packages/game-data/sources/constellation-upgrades.lock.json)。
- 本批升级阶数：Albedo 1/2/4/6；Diona 6；Fischl 6；Mona 1/2/4/6；Qiqi 1/2/4/6；Sucrose 6；Venti 1/2/4/6。
- 以下 `C/<角色>:行号` 指 `packages/content/src/characters/<slug>/combat.ts`，`U/<角色>.constellationN` 指上述固定 GO JSON 的 `upgradedDescription`，不是另一个在线版本。
- 「已有」表示声明与本条机制相符，不代表已做完整客户端 / 实战回归。「缺项」经过完整角色文件和注册链核查，不能仅由 ID 不存在推断。
- 「当前指标不相关」不等于机制不存在：独立协同攻击、复活、能量、次数不自动并入原有一次命中。已声明但未发布成指标的基础动作另列。

### 共享执行证据

1. [效果聚合](../../../packages/content/src/combat-action-effects.ts#L42)直接使用角色的 `actionEffects`，没有按这些角色 ID 暗补命座。
2. [目标筛选](../../../packages/content/src/combat-action-effects.ts#L130)依据显式 `targetFilter`；
   [前台判断](../../../packages/analyzer/src/effects/action-effects.ts#L686)依据 `requiresRecipientOnField` / lifecycle；
   [未声明生命周期时的兼容路径](../../../packages/analyzer/src/scenario/effect-lifecycle.ts#L67)不会从名称中的“当前角色”“领域内”推断前后台。
3. [辅助来源面板](../../../packages/analyzer/src/metrics/runtime.ts#L381)也会筛选来源动作的自身属性效果，因此将状态属性绑定某一伤害反应类型会漏掉治疗。
4. [反应星扩散](../../../packages/analyzer/src/evaluators/direct.ts#L767)同样传入 `candidateSpecialReactionKinds: ["stellar_swirl"]`；
   只补 `specialReactionKinds` 不足以表达“仅天赋 / 技能直接造成的星伤”。
5. 本次只读运行了真实声明适配检查：`isCombatActionEffectApplicable(Qiqi.C2, Qiqi.E持续治疗动作) === false`。
   这是明确的筛选证据，不是捏造伤害值；未跑大批数值测试。

## Priority findings

| 编号 | 问题与影响 | 证据与修复方向 |
|---|---|---|
| US-01 | 阿贝多 C1 升级后的自身防御 +50% 完全缺失，直接影响当前刹那之花，也影响以其防御换算的队伍增伤。 | `U/Albedo.constellation1`；[C/Albedo:116](../../../packages/content/src/characters/albedo/combat.ts#L116)。声明一次来源自身防御属性，后续各项读取同一最终防御，不重复手算。 |
| US-02 | 阿贝多 C6 的 17% 增伤没有受益者前台限制，选中后后台动作也可能吃到；C4 同样缺明确前台限制。 | 原文明确“当前场上角色”；[C/Albedo:153](../../../packages/content/src/characters/albedo/combat.ts#L153)。C4 通常因下落动作本身在前台而不暴露，但不能把它算作完整范围声明。 |
| US-03 | 迪奥娜 C6 的四项 40% 反应加成没有前台约束，和已限制前台的 200 精通不一致。 | `U/Diona.constellation6`；[C/Diona:128](../../../packages/content/src/characters/diona/combat.ts#L128)。保留领域 / 辉映的现有显式准备语义，但后台受益者不能只靠勾选进入领域。 |
| US-04 | 菲谢尔 C6 加倍的攻击 / 精通增益没有受益范围，可能错误作用于其他后台队友。 | `U/Fischl.constellation6` 引用 `lockedPassive.description.5`，范围是菲谢尔本人 + 当前场上其他角色；[C/Fischl:113](../../../packages/content/src/characters/fischl/combat.ts#L113)。基底与 C6 增量都需同一“自身或前台队友”范围，不应简单给全部效果加前台限制而排除后台菲谢尔本人。 |
| US-05 | 莫娜 C1 普通 15% 反应增益和升级后台触发后的 24% 均未声明。 | `U/Mona.constellation1`；[C/Mona:150](../../../packages/content/src/characters/mona/combat.ts#L150)。覆盖感电、月感电、蒸发、水扩散、月结晶；现有魔女固有天赋的另一个 15% 蒸发不是 C1。后台提升是 `15% × 160% = 24%`，不是加 160%。 |
| US-06 | 莫娜 C2 重击命中后的全队 +80 精通缺失。 | `U/Mona.constellation2`；[C/Mona:150](../../../packages/content/src/characters/mona/combat.ts#L150)。自己和队友均可受益；退场后仍有 12 秒，不应限定受益者前台。 |
| US-07 | 莫娜 C4 魔导受益者额外 +15% 暴伤缺失；普通 +15% 暴率已有。 | `U/Mona.constellation4`；[C/Mona:181](../../../packages/content/src/characters/mona/combat.ts#L181)。按受益角色魔导身份 + 星异敌人条件，不是全队无差别暴伤。 |
| US-08 | 莫娜 C6 现有重击指标只含最高 180% 增伤，遗漏对星异目标“造成原本 200% 伤害”；新积层条件也未体现。 | `U/Mona.constellation6`；[C/Mona:92](../../../packages/content/src/characters/mona/combat.ts#L92)。原本伤害倍率与普通增伤区必须分开；不能简单再加 100% `damageBonus`。 |
| US-09 | 七七 C2 +50% 攻击不是完全没做，而是被错误限到“当前动作是星超导”；辉映状态中的 E 治疗、其他动作和星扩散场景被漏掉。 | `U/Qiqi.constellation2`；[C/Qiqi:150](../../../packages/content/src/characters/qiqi/combat.ts#L150)。须按来源辉映状态判定，自身属性不应按受益动作反应种类窄化。C6 已显式引用此来源攻击快照，改动时须保留防重与累计。 |
| US-10 | 七七 C6 当前只有“非自身星超导 +600% 来源攻击”，缺直伤星扩散、缺受益者前台限制。 | `U/Qiqi.constellation6`；[C/Qiqi:162](../../../packages/content/src/characters/qiqi/combat.ts#L162)。补星扩散时必须同时区分直伤与全队加权反应星扩散，后者不应自动获得洞玄。当前采用基础区加值；本次没有额外机制证据认定该乘区错误，不借范围修复变更乘区。 |
| US-11 | 砂糖 C6 额外给魔导角色 8.57142% 对应元素伤害缺失。 | `U/Sucrose.constellation6`；[C/Sucrose:152](../../../packages/content/src/characters/sucrose/combat.ts#L152)。沿用同一元素转化选择，普通 20% 与魔导额外项独立叠加，不需要新增元素开关。 |
| US-12 | 温迪 C2 仍是旧版 12% 风 / 物减抗，升级明确是 24%；现有 E 点按指标也未含“风起之时”原本 300% 伤害。 | `U/Venti.constellation2`；[C/Venti:163](../../../packages/content/src/characters/venti/combat.ts#L163)、[E 点按](../../../packages/content/src/characters/venti/combat.ts#L16)。减抗变更明确；强化 E 的默认准备状态需确认，不能把 25% 获得概率直接乘本次伤害。 |
| US-13 | 温迪 C4 仍是旧“拾球后仅自身 +25% 风伤”，漏升级后当前场上其他角色；触发也已变成 E / Q 后。 | `U/Venti.constellation4`；[C/Venti:180](../../../packages/content/src/characters/venti/combat.ts#L180)。范围为温迪本人 + 前台队友，不能用一个全局前台标记排除温迪后台 Q。 |
| US-14 | 温迪 C6 对受 Q 伤害目标的自身 +100% 暴伤缺失，影响 E 与 Q 等适用动作。 | `U/Venti.constellation6`；[C/Venti:189](../../../packages/content/src/characters/venti/combat.ts#L189)。C6 减抗仍应保留，并为自身暴伤复用同一目标已受 Q 命中的条件；不应给队友这 100% 暴伤。 |

## Per-rank review

### 阿贝多 / Albedo

当前发布：单次刹那之花、瓶中人的天慧精通提升。E / Q 初段只是已声明的基础动作。
升级来源：[固定 GO 原文](https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Albedo_gen.json#L156)。

| 阶数 | 普通 / 升级条款核对 | 当前状态 |
|---|---|---|
| C1 | 刹那之花返还 1.2 能量；升级另加施放 E 后 20 秒自身防御 +50%。 | 返能不改变当前单次值；防御真缺项 US-01。数值组 `constellation1=[1.2,0.5,20]` 有证据，并非数据库缺少系数。 |
| C2 | 0–4 层生灭计数，每层给 Q 初段 / 生灭之花加 30% 防御；升级后台满层清除后出现 3 朵、各 300% 防御且视为 Q 伤，并触发已解锁 A4。 | 当前刹那之花不是生灭之花，不能直接相加。Q 基础动作未实现计数加值；后台独立花未建事件。现有 A4 125 精通声明不是重复叠第二份 125 的理由。是否增加独立指标 / 改动作范围需用户决定。 |
| C3 | E 等级 +3。 | 已有 [C/Albedo:201](../../../packages/content/src/characters/albedo/combat.ts#L201)。 |
| C4 | 阳华内前台下落 +30%；升级摧毁瑰银跳跃后，下一次坠地冲击另 +30%。 | 普通 30% 已有显式准备，但前台字段缺失；第二项未声明。第二项只适用坠地冲击，不是整个下落多段都 +30%；默认是否视为已准备需确认。 |
| C5 | Q 等级 +3。 | 已有 [C/Albedo:203](../../../packages/content/src/characters/albedo/combat.ts#L203)。 |
| C6 | 阳华内、结晶盾或月笼条件下前台角色 +17%；升级 Q 摧毁瑰银视作 C2 满 4 层，随后 20 秒生灭之花加 250% 防御。 | 17% 已声明但范围缺 US-02；后两项不改变当前刹那之花，未建对应 Q / 生灭之花逻辑。不得向刹那之花错误添加 250% 防御。 |

相邻风险：刹那之花动作 [C/Albedo:31](../../../packages/content/src/characters/albedo/combat.ts#L31)未声明 `fieldPresence`，当前默认被当作前台；
这会掩盖 US-02，修复 C6 前台筛选时需要一并明确该后台指标身份，不是新的命座系数问题。

### 迪奥娜 / Diona

当前发布：点按基础护盾、领域单跳治疗。猫爪伤害 / Q 初段不是发布伤害指标。
升级来源：[固定 GO 原文](https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Diona_gen.json#L180)。

| 阶数 | 普通 / 升级条款核对 | 当前状态 |
|---|---|---|
| C1 | Q 结束返还 15 能量。 | 不改变本次护盾 / 治疗值；不伪造充能百分比。 |
| C2 | E 伤害 +15%、护盾吸收 +15%，并给附近其他场上角色额外 50% 盾。 | 已有整体基础盾 ×1.15 [C/Diona:203](../../../packages/content/src/characters/diona/combat.ts#L203)；E 伤害 +15% 尚未接到基础动作；联机盾不是当前自身基础盾，不应再乘 0.5。 |
| C3 | Q 等级 +3。 | 已有，作用于治疗天赋 [C/Diona:284](../../../packages/content/src/characters/diona/combat.ts#L284)。 |
| C4 | 领域内瞄准蓄力时间 -60%。 | 不改变当前护盾 / 治疗单次值。 |
| C5 | E 等级 +3。 | 已有，作用于护盾天赋 [C/Diona:286](../../../packages/content/src/characters/diona/combat.ts#L286)。 |
| C6 | 领域内低血受疗 +30%，高血精通 +200；升级自身生命 +25%，领域内对应普通 / 星反应 +40%。 | 自身生命、自己的治疗指标低血分支、前台精通均已有；40% 前后台范围错误 US-03。见下方跨治疗者受疗缺口。 |

跨治疗者受疗缺口：C6 原文提高领域内角色的**受治疗加成**，不是只提高迪奥娜的治疗。
现状仅写在迪奥娜治疗指标 `recipientIncomingHealingBonuses` [C/Diona:261](../../../packages/content/src/characters/diona/combat.ts#L261)；
[通用受益者解析](../../../packages/analyzer/src/metrics/runtime.ts#L166)只汇总手填和装备受疗，
[治疗公式](../../../packages/analyzer/src/metrics/healing.ts#L107)只读取当前来源指标上的命座条款。
因此由另一名治疗角色给同一低血前台受益者治疗时，不会自动带入迪奥娜 C6。这是通用队友受疗来源能力缺口，不能靠复制到每位治疗角色解决；当前迪奥娜自身治疗路径并非漏掉 30%。

### 菲谢尔 / Fischl

当前发布：奥兹部署后一次普通攻击；已有后台身份及登场面板快照。
升级来源：[固定 GO 原文](https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Fischl_gen.json#L183)。

| 阶数 | 普通 / 升级条款核对 | 当前状态 |
|---|---|---|
| C1 | 无奥兹时跟随菲谢尔普攻的 22% 攻击协同伤。 | 当前指标前提就是奥兹在场，不能加进该指标；未建独立鸦眼事件。 |
| C2 | 施放 E 的额外 200% 攻击伤害 / 范围扩大。 | 不是部署后奥兹普通一跳，不合并；没有对应召唤额外伤害事件。 |
| C3 | E 等级 +3。 | 已有 [C/Fischl:167](../../../packages/content/src/characters/fischl/combat.ts#L167)。 |
| C4 | Q 施放额外 222% 攻击雷伤、结束自疗 20% 生命。 | 自疗已作为治疗能力登记 [C/Fischl:11](../../../packages/content/src/characters/fischl/combat.ts#L11)，不是治疗数值指标；2026-11-11用户确认额外222%雷伤本批不新增独立指标、明确未计入，不并入奥兹普通一跳或C6协同。 |
| C5 | Q 等级 +3。 | 已有 [C/Fischl:169](../../../packages/content/src/characters/fischl/combat.ts#L169)。 |
| C6 | 奥兹延长 2 秒；跟随前台攻击另造成 30% 攻击雷伤；协同命中后魔女攻击 / 精通增益提高 100%、持续 10 秒。 | 延长无须折成单跳；30% 是另一种协同事件，不能默认加到奥兹定时一跳。魔女增量已有各 +22.5% 攻击 / +90 精通，与基底合计 +45% / +180，缺受益范围 US-04。 |

保留现有反应准备选择，不由此次盘点推断已经触发超载 / 感电。上述为首次盘点状态；C6 协同的独立指标已于2026-11-09获用户批准，见本文末节。

### 莫娜 / Mona

当前发布：星异增伤、可按 C6 配置 0–3 秒的重击；低命重击本身可用，锁零的是 C6 增伤参数。
升级来源：[固定 GO 原文](https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Mona_gen.json#L170)。

| 阶数 | 普通 / 升级条款核对 | 当前状态 |
|---|---|---|
| C1 | 星异目标命中后 8 秒指定反应增伤 15%；冻结延长 15%；后台角色触发上述效果时伤害提升至原本 160%。 | 反应加值缺项 US-05；冻结时长不影响当前一次伤害。后台描述讲的是“触发上述效果”，不能未经核实按当前受益者后台机械替换为 24%。 |
| C2 | 普攻 20% 自动重击、5 秒间隔；升级 Q 后 5 秒下一普攻必定触发；重击命中后全队精通 +80、12 秒。 | 当前重击不是普攻触发概率合计，不能再乘 20%；次数 / 触发额外重击未建但不改变其单次倍率。全队精通真缺 US-06。 |
| C3 | Q 等级 +3。 | 已有并影响星异指标 [C/Mona:245](../../../packages/content/src/characters/mona/combat.ts#L245)。 |
| C4 | 对星异目标全队暴率 +15%；魔导角色额外暴伤 +15%。 | 普通暴率已有显式星异条件；魔导暴伤缺 US-07。不能因与另一个魔女被动一样数值为 15% 就认为已经覆盖。 |
| C5 | E 等级 +3。 | 已有 [C/Mona:247](../../../packages/content/src/characters/mona/combat.ts#L247)。 |
| C6 | 每秒 +60%、最多 +180% 下次重击增伤；升级新增在场且星异敌人存在的积层途径，并对星异目标造成原本 200% 重击伤害。 | 普通增伤已有、低命参数锁零正确；升级倍率缺 US-08。新积层条件影响说明 / 准备条件，不表示必须重新模拟秒表。 |

### 七七 / Qiqi

当前发布：E 寒病鬼差单次持续治疗；普攻 / E 初段 / Q 初段仅为基础动作。
升级来源：[固定 GO 原文](https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Qiqi_gen.json#L172)。

| 阶数 | 普通 / 升级条款核对 | 当前状态 |
|---|---|---|
| C1 | 鬼差命中真符返能 2；辉映状态鬼差 / 协同命中额外返能 6、6 秒间隔。 | 均不改变一次持续治疗值。 |
| C2 | 冰附着目标自身普攻 / 重击 +15%；辉映·星烁时自身攻击 +50%。 | 普通攻击增伤未声明，但不影响当前 E 治疗；自身攻击已有却被反应筛选错误缩窄，确定影响当前治疗，见 US-09。 |
| C3 | Q 等级 +3。 | 已有 [C/Qiqi:226](../../../packages/content/src/characters/qiqi/combat.ts#L226)；不应加到 E 治疗。 |
| C4 | 真符目标攻击 -20%；真符治疗额外给生命比例最低角色一次 180% 来源攻击治疗。 | 减敌方攻击不在当前输出模型；额外治疗未实现，但其触发是“真符治疗”，不是当前“鬼差持续治疗”，不能直接加到现有 E 指标。是否增加独立治疗指标需确认。 |
| C5 | E 等级 +3。 | 已有并作用于现有治疗 [C/Qiqi:228](../../../packages/content/src/characters/qiqi/combat.ts#L228)。 |
| C6 | Q 复活及恢复 50% 生命；升级 Q 获得 4 层洞玄，非七七的前台角色以天赋 / 技能直接造成星超导或星扩散时消耗一层、加 600% 七七攻击。 | 复活不是当前 E 治疗。洞玄星超导已有，且显式读取 C2 攻击快照，但范围和星扩散覆盖不足 US-10；4 层不能直接乘到每次伤害上。 |

相邻但不属于命座的缺口：同一固定 JSON 的 `lockedPassive.description.3` 明确辉映·星扩散给队伍冰扩散 / 星扩散 +50%；
现有 [C/Qiqi:131](../../../packages/content/src/characters/qiqi/combat.ts#L131)仅有超导 / 星超导两项。
修 C2 辉映资格 / C6 星扩散时应并列跟踪此缺项，不能把它错误归属 C6 或只在 C6 开启。

### 砂糖 / Sucrose

当前发布：火 / 冰普通扩散、固定 50 精通分享与自身精通 20% 分享。
升级来源：[固定 GO 原文](https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Sucrose_gen.json#L173)。

| 阶数 | 普通 / 升级条款核对 | 当前状态 |
|---|---|---|
| C1 | E 可使用次数 +1。 | 已作为技能准备能力登记 [C/Sucrose:10](../../../packages/content/src/characters/sucrose/combat.ts#L10)，不会错误使单次扩散翻倍。 |
| C2 | Q 持续时间 +2 秒。 | 不改变当前单次扩散 / 精通分享。 |
| C3 | E 等级 +3。 | 已有 [C/Sucrose:265](../../../packages/content/src/characters/sucrose/combat.ts#L265)；普通扩散本身不按天赋倍率增加，不能要求结果必变。 |
| C4 | 累计 7 次普攻 / 重击命中随机减 E 冷却 1–7 秒。 | 不改变当前单次指标，不伪造平均伤害倍率。 |
| C5 | Q 等级 +3。 | 已有 [C/Sucrose:267](../../../packages/content/src/characters/sucrose/combat.ts#L267)。 |
| C6 | Q 转化元素全队对应元素伤害 +20%；升级魔导受益者另 +8.57142%。 | 普通四种互斥元素选择已有；升级缺 US-11。普通扩散不吃普通元素增伤，所以砂糖自己的扩散指标不因此变大是正确的，队友普通直伤仍会受影响。 |

### 温迪 / Venti

当前发布：E 点按一次、Q 暴风之眼一跳；未发布瞄准箭 / 飓风箭指标。
升级来源：[固定 GO 原文](https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Venti_gen.json#L171)。

| 阶数 | 普通 / 升级条款核对 | 当前状态 |
|---|---|---|
| C1 | 瞄准两枚各 33% 分裂箭；升级飓风箭两枚各 20% 追踪箭、0.25 秒间隔。 | 不属于 E / Q 一跳；未建这些箭指标，不能把 66% / 40% 加到 E / Q。 |
| C2 | 普通 E 减风 / 物抗 12%，击飞额外 12%；升级直接 24%，Q 后或飓风箭概率赋予下一次点按 E 原本 300% 伤害，并重置 E 冷却。 | 普通基础 12% 已有，击飞分支未做；升级减抗和强化 E 缺 US-12。升级不能再保留一套额外击飞 12% 后堆成 36%。 |
| C3 | Q 等级 +3。 | 已有 [C/Venti:266](../../../packages/content/src/characters/venti/combat.ts#L266)。 |
| C4 | 普通拾球自身 +25% 风伤；升级 E / Q 后自身和当前场上其他角色 +25% 风伤。 | 普通已有；升级范围及条件缺 US-13。不是给其他后台角色。 |
| C5 | E 等级 +3。 | 已有 [C/Venti:268](../../../packages/content/src/characters/venti/combat.ts#L268)。 |
| C6 | Q 命中目标风抗 -20%，转化元素抗 -20%；升级温迪对这些目标暴伤 +100%。 | 普通风减抗 + 互斥转化减抗已有；自身暴伤缺 US-14。减抗属于目标，可惠及前后台攻击者；自身暴伤不受益给队友。 |

## Decisions to ask before semantic changes

1. **莫娜 C1 后台触发快照**：原文区分“后台角色触发上述效果”，系统当前只有真实前台身份，未保存是谁在何时触发星异后的增益。先向用户确认采用当前受益者身份近似、明确触发者，或其他默认准备；不能默认为“莫娜在后台所以全队 24%”。
2. **温迪 C2 强化 E 默认准备**：Q 后首次 E 可以确定 300%；另一来源是飓风箭命中的 25% 获得概率。现有 E 点按指标默认采用哪个快照需要确认，不能混成期望频率。
3. **阿贝多 C4 瑰银跳跃**：是否在前台坠地冲击指标中默认按已摧毁瑰银准备，从而合计 60%（普通 30% + 额外 30%）；还是保留显式准备。注意额外项并非整个下落攻击全段。
4. **独立事件 / 新指标范围**：阿贝多 C2 后台生灭之花、七七 C4 真符额外治疗、菲谢尔 C6 协同攻击均不是现有一次指标的同一事件。若本轮只补既有指标和队友增益，记录当前范围外及理由；若要新增，由用户指定单独显示或合计，不能自行加进已有值。
5. **七七辉映前提**：自身攻击属性要按辉映状态生效，不能以当前治疗 / 伤害的反应类型冒充状态。优先复用已经确认的队伍可触发规则；不能仅因为 C2 就对无辉映队伍常驻 +50%。原文 `lockedPassive.description.4` 提供极星辉域 / 星扩散后的资格依据。

## Proposed implementation order

1. 先迁移每阶普通 / 升级来源与条款，不改变结果；有已有错误执行的条款保留执行引用并明确 `unreviewed` / 待修，不标完整。
2. 先修受益者范围：Albedo C4/C6、Diona C6、Fischl C6、Qiqi C6、Venti C4；统一 source / recipient / on-field，不给每个反应贡献者重新设前台。
3. 补确定属性 / 增伤 / 暴击项：Albedo C1，Mona C2/C4，Sucrose C6，Venti C2 减抗/C6；Qiqi C2 状态属性同时用于伤害、治疗和 C6 来源换算。
4. 用户确认后接 Mona C1 触发快照、Mona C6 / Venti C2 的“原本伤害”倍率、Albedo C4 额外准备；保留既有乘区与来源证据，不把倍率一律塞进增伤区。
5. 通用补洞单列：队友提供的受疗加成（Diona C6）及“直接星反应”过滤（Qiqi C6），不能用角色专用判断或复制公式补丁。
6. 少量系统场景验证累计门槛、同一队伍切前后台、普通 / 直伤星反应 / 反应星扩散区分、自身最终属性被辅助指标和队友加值共同读取。不得以角色文件都能 typecheck 代替这些语义验证。

首次盘点没有改动运行代码，也没有把全部条款标记为已实现；以下是随后获批的实施范围，不表示其余发现已全部修复。

## 实施记录：Albedo / Diona / Fischl

2026-10-22：三位角色的六阶普通与升级命座现已归入各自的 `constellations.ts`，由共享投影生成已有 actionEffects、天赋等级加成和能力声明；迪奥娜指标内的护盾 / 治疗条款使用结构化执行引用归属，未复制公式。

| 项目 | 当前实现 | 保留边界 |
|---|---|---|
| US-01 阿贝多 C1 | 施放战技后自身防御 +50%，前后台保留，同时进入刹那之花及来源最终防御转增伤。 | 不伪造回能收益或循环。 |
| US-02 阿贝多范围 | 刹那之花明确后台；C4、C6 仅实际前台受益者生效。 | C6 结晶盾 / 月笼仍保留现有显式条件选择。 |
| 用户确认的阿贝多 C4 | 阳华下落 +30% 默认准备；双魔导队可生成瑰银时默认已完成瑰银跳跃，**已声明的前台坠地冲击**额外 +30%，合计 +60%。 | 额外项使用 `plungeImpactOnly` 和经倍率核验的 damage-part 标记；空中碰撞 / 未标明落地段不加。非双魔导不虚构瑰银，仅基础 +30%。 |
| US-03 迪奥娜 C6 | 四项普通 / 星反应 +40% 全部要求领域中的实际前台角色，与已有 200 精通规则一致。 | 自身 +25% 生命仍不受前后台限制；跨治疗者低血受疗 +30% 底座尚未补。 |
| US-04 菲谢尔范围 | 基础与 C6 额外的攻击 / 精通共用 `any_of(本人, 非本人且实际前台)` 生命周期。 | 后台菲谢尔本人仍获得自身增益；其他后台角色即便有前台属性快照也不冒充实际前台。继续保留反应 / 奥兹协同的原显式准备。 |

实现文件：

- `packages/content/src/characters/albedo/{combat,constellations}.ts`
- `packages/content/src/characters/diona/{combat,constellations}.ts`
- `packages/content/src/characters/fischl/{combat,constellations,effects}.ts`
- `packages/analyzer/test/integration/effects/constellation-support-field-scope.test.ts`
- 既有 `constellation-current-action-effects.test.ts` 仅调整获授权的 Albedo C4 用例：默认生效、旧显式 ID 不重复、双魔导落地合计 60%。

首次实施未增加这些独立指标；当时阿贝多生灭计数 / 生灭之花、迪奥娜猫爪伤害 +15% 与跨治疗者受疗、菲谢尔独立协同攻击保留明确缺项。后续批准的范围以追加实施记录为准，不能将历史排除理由当成永久排除，也不能以“六阶都有声明”冒充全部机制完成。

验证：Content typecheck / build、Analyzer typecheck 通过；Content 归属及注册测试 11 项通过；新增五组真实场景矩阵及已有前后台集成测试首轮合计 11 项通过。追加的“阿贝多 C1 防御进入队友读取的来源最终防御”断言发现共享来源防御路径排除了自动角色效果；共享层现已修复，连同 C6 累计与五郎团队防御 / 前台固定防御区分的矩阵复跑通过。未提交、推送或部署。

## 实施记录：Mona

2026-10-22：用户确认 C1 的“由后台角色触发”开关默认关闭后，完成莫娜六阶普通 / 升级来源与执行归属迁移。全部生产声明仅在 `packages/content/src/characters/mona/`。

| 项目 | 当前实现 | 关键边界 |
|---|---|---|
| US-05 C1 五种水相关反应 | 星异目标准备下，感电、月感电、蒸发、水元素扩散、月结晶均 +15%；唯一新增开关打开后额外 +9%，合计 +24%。 | 不从当前前后台猜测历史触发者；内部按乘区派生的效果不变成五个用户开关。冻结时长不折算伤害。 |
| US-06 C2 全队精通 | 默认完成重击命中准备，全队（含自身及后台队友）获得 80 精通、退场保留。 | 不要求双魔导；保留来源 C2 门槛和重击能力证明；不把概率自动重击并入当前命中。 |
| US-07 C4 魔导暴伤 | 原 C4 星异开关的 +15% 暴率保持；同一选择派生魔导受益者 +15% 暴伤。 | 非魔导只拿暴率，后台魔导也可拿暴伤；不增加第二个星异开关或擅自默认打开旧 C4。 |
| US-08 C6 原本 200% | 复用 `baseDamageFlat + source_final_attack + talent_parameter`，在原星异状态有效且命座达到 C6 时额外加入一份重击倍率 × 最终攻击。 | 仅当前莫娜重击及自身生效；与把技能基础翻倍等价，但不翻倍外部羽毛、不塞入普通增伤区。原 0–3 层增伤仍保留，说明覆盖前台星异积层途径。 |

C6 公式依据：同一固定 GO 提交的 `Characters/Mona/index.tsx:309–332` 将倍率传给 `dmgNode` 的 `specialMultiplier`，`Characters/dataUtil.tsx:158–183` 明确只乘天赋倍率与攻击基础值，未扩大到之后的额外基础加值。已在 C6 条款 evidence 固定两个源码路径，不仅凭“原本伤害”字样推断乘区。

新增 `packages/analyzer/test/integration/effects/constellation-mona-effects.test.ts` 五组集成验证：C0/C1/C2/C6 门槛、前台及后台蒸发、实际菲林斯月感电与兹白月结晶、五反应族与不相关反应、C2 自身 / 前台 / 后台受益、C4 魔导身份及原开关，以及 C5/C6 同配置带茜特菈莉外部羽毛时的基础翻倍辨别。Content typecheck/build、Analyzer typecheck 和两批新增测试合计 10 项通过。普通概率重击、爆发后自动重击触发、持续时间不新增独立指标；本批没有新的待决策开关。

## 2026-11-09追加：菲谢尔C6独立协同射击

- 用户批准新增独立指标，不与奥兹定时雷弹合计。新增`fischl.constellation.6.evernight_raven.coordinated_shot`，名称为“永夜之禽 / 协同射击单次伤害（无反应）”；指标和事件均要求C6，复用Catalog及服务端累计解锁机制。
- 单次自身基础为`0.3 × 菲谢尔最终攻击`，随后进入既有普通战技雷伤的增伤、暴击、防御和抗性计算。固定30%不随E等级增加；原奥兹雷弹仍读取累计C3后的E等级，不添加这次协同。参数值固定到自有7.1库同一来源的C6原文，另在角色自有`evidence.ts`登记倍率证据。
- [KQM机制证据](https://library.keqingmains.com/evidence/characters/electro/fischl#c6-evernight-raven)用于核对战技类别、前台普攻动作触发及沿用奥兹快照；其中历史测试不是本项目对当前版本的独立游戏实测。指标允许菲谢尔本人或队友作为真实前台，原能力查询仅检查该前台的普攻能力。未知前台不借用后台角色的普攻能力。
- 复用原`statCaptureFieldPresence`与`attack/elementalDamageBonus`快照声明，不改变真实前台。后台协同可保留班尼特攻击，但不借此得到迪奥娜前台精通；既有宵世幻奏反应/协同准备开关不在本次改为自动，C1/C2/C4额外伤害等原范围也不扩张。
- 生产变更仅在菲谢尔目录及生成的倍率证据注册表，不增加共享字段、公式、玩家输入或计算链。命座条款引用该事件和指标，正式结果解释为已应用；原奥兹指标中则为指标不相关。
- 初步验证：既有三个Analyzer集成文件15项、Content全部182项、Analyzer类型检查及HTTP/Catalog文件11项通过。HTTP测试草稿误读了未公开的`evaluation.actionExpectedDamage`，核对契约后改为现有`rotation.dpr`；没有修改服务端响应或伤害期望。首次完整门禁发现新增固定倍率缺少审阅证据登记，已补角色证据和生成注册表，保留完整性断言，后续复验记录附下。
- 盘账仍为127形态、762条普通/41条升级原文，2阶待审/34阶待补/720阶已交代/6阶不可解锁；条款改为724已实现、38未实现、2待审、318范围外，结构问题0。整体98/111保持，不把新增一个已批准指标当成全计划完成。未提交、推送或部署。

### 2026-11-11验证补记

11月9日完整门禁摘要`.turbo/runs/3LrrMOxG4qi4AIxkWIB5bfQfVnV.json`为22/23成功，唯一失败是新增菲谢尔C6证据后，Content测试仍预期108条。逐项核对新增记录后，将库存断言改为109，并明确断言该动作只有一条`c6-evernight-raven-coordinated-shot`证据、固定攻击倍率0.3；没有修改伤害数值或降低完整性门槛。Content全部43文件182项复验通过，最终全仓复验另附。

同日与已批准的温迪C2／云堇C1装备机会一起完成全仓复验：`test/typecheck/build`23/23成功，11项有效缓存，用时2分1.847秒，摘要`.turbo/runs/3LwcqolpCLgCAMJ9ReDdLGX7Tdb.json`。该Content失败已解决；不据此关闭全角色语义或运行时解释总验收，未提交、推送或部署。
