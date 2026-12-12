# 旧任务清账：命座累计语义

审查日期：2026-10-22。代码基线：`93db2a4fe3e9a8beb50a874a44752da6492ce994`。
本记录前半部分是第 6.1 项的初始清账，核对原第 1—5 节中未勾选的 9 项；后续实施验收见末节，不能将初始缺口当作当前状态。
2026-10-22 扩展前的状态为 11/20；扩展后的任务总数不能当作旧任务完成率的分母。

## Evidence boundary

- 本轮查看当前源码、已有测试断言和固定来源；没有重跑全量测试、构建或部署。
- “已有测试”表示仓库中存在对应断言，不等于本轮运行通过，更不等于全部角色语义已认证。
- “待验收”不能改称“未实现”；同样，已具备通用能力也不能代替角色内容接入和完整性审阅。
- 按 [ADR-0027](../../../docs/adr/0027-own-constellation-mechanisms-per-character.md)，原文条款、执行归属及当前适用状态必须分开。

## Review

### 2.5 最终精通换算带上限的同段攻击倍率

状态：**底座已实现，内容接入及完整验收待补**。

- `packages/content/src/combat/types.ts` 的 `CombatActionEffectFinalElementalMasteryScalar` 已有来源最终精通、偏移和上限；`CombatActionMatchedAdditiveDamageTerm.coefficient` 已接受该类型。
- `packages/analyzer/src/effects/value-resolution.ts` 的 `resolveMatchedActionAdditiveDamageTerm` 选择最终精通解析分支；`resolveFinalElementalMasteryScalar` 读取来源 Build 的最终精通并应用上限，不把它当普通增伤。
- 当前注册表没有角色以 `matchedActionAdditiveDamageTerm` 配合 `coefficient.kind = final_elemental_mastery` 声明消费者。现有固定倍率同段项测试不能证明这条动态分支已贯穿来源属性、上限、基础伤害和轨迹。
- 后续：在有固定原文依据的真实条款上接入，增加一个覆盖低命座、未满/达到上限及来源精通变化的系统集成场景；不要重造已有解析能力，也不要为验收虚构角色常量。

### 2.6 队伍最高最终精通与原动作最终暴击率触发概率

状态：**明确仍有共享表达能力缺口**。

- 现有 `final_elemental_mastery` 从 `sourceFinalElementalMasteryByBuildId.get(source.buildId)` 读取一个来源，不是遍历队伍后取最大值。`CombatActionEffectValue` 当前没有队伍最高最终精通的值类型；`team_burst_energy_cost` 也不是该能力。
- `CombatActionAdditionalDamageEvent.expectedTriggerProbability` 当前仅接受 `number | CombatActionEffectScalar`；后者仅有固定值和精炼表。`resolveAdditionalDamageEvent` 解析后检查 `0..1`，没有读取原动作最终暴击率或将其封顶为触发概率的分支。
- `packages/analyzer/test/system/event-base-eligibility.test.ts` 已验证伊法/宵宫固定 50% 触发概率，这不能代替动作最终暴击率触发能力。
- 后续：按已批准设计分别实现队伍取最大值和动作暴击触发；用一组最高精通来自其他队员的场景及暴击率超过 100% 的场景验收。不得用来源自身精通或固定概率冒充完成。

### 3.1 所有已审计 C6 伤害指标的累计效果

状态：**已有多批实现，但全量完整性尚未验收**。

- `packages/analyzer/test/system/c6-cumulative-character-effects.test.ts` 已断言阿蕾奇诺 C1/C6 同段项、赛诺低命精通与追加段、八重 C2 杀生樱倍率、纳西妲 C4 等真实场景。
- `packages/analyzer/test/system/c6-cross-cutting-behavior.test.ts` 已断言追加段独立技能类别、绫人 C5/C6 边界、尼可与欧洛伦的累计低命，以及奈芙尔的事件替换。
- 但既有 `CharacterCombatCoverage` 没有每阶完整条款库存；`validateCombatRegistryIntegrity` 只能验证已声明项，不能发现整条漏写。不能因这些代表用例存在而宣称全部角色完成。
- 后续：第 7—8 节建立原文到机制的全量清单后，对照既有实现逐批补漏；保留已有正确行为与测试，不整体重写。

### 3.2 C6 治疗、属性增益及特殊反应

状态：**共享能力与若干内容已实现，全量内容仍待清账**。

- `packages/analyzer/test/system/healing-constellation-system.test.ts` 已覆盖命座附加治疗项、单项上限、受益者受疗加成和条件轨迹；这是共享能力验证，不是每名治疗角色的原文审阅。
- `packages/analyzer/test/system/c6-cross-cutting-behavior.test.ts` 已有伊涅芙 C6 月感电事件及雅珂达 C6 月兆受益者双暴断言。
- `packages/content/src/characters/yumemizuki-mizuki/combat.ts` 已有 C6 普通扩散固定双暴与星扩散双暴条款，但辉映补充分支和 C4 额外治疗仍须与对应固定补充原文对齐，不能只信现有数值。
- 后续：以全库存逐条核对，明确区分数值缺实现、当前单次指标无关、游戏不可用与原文待核实，不能统一标为已完成或范围外。

### 3.3 命座专属指标门槛与说明性排除

状态：**门槛基础及大量内容已实现，完整语义审查未完成**。

- `packages/analyzer/src/metrics/runtime.ts` 的命座检查会拒绝低于指标门槛的配置。
- `packages/content/src/catalog/index.ts` 投影最低命座；`apps/web/features/calculation-setup/calculation-target-selector.tsx` 按当前所选 Build 过滤伤害和辅助指标。
- `packages/analyzer/src/audit/metric-integrity.ts` 校验门槛范围，并对命名含 `.constellation.N.` 的指标核对命座一致性。
- 这些是有效门槛能力，但 ID 正则不是完整的机制所有权；也没有逐条判定 `detail` 中的排除说明是否真的不影响当前指标。
- 后续：第 7—8 节以条款归属替代命名推断的完整性依据，逐条清理过时排除；不把原文审查降格成禁词扫描。

### 4.2 API/Web 的低命座边界集成测试

状态：**API 代表场景已有，Web 专门交互验收仍缺**。

- `apps/api/test/integration/metric-regression-analysis.test.ts` 已验证玛薇卡 C6 伤害指标的 C5 直接请求被拒绝，也覆盖旧无反应 ID 的兼容入口。
- `apps/api/test/integration/support-metrics.test.ts` 的 `rejects a constellation-exclusive support metric below its declared minimum` 已覆盖辅助指标绕过前端请求的拒绝。
- Web 当前过滤代码存在，但 `apps/web/test/unit/catalog.test.ts` 检查的是目录投影与载荷预算；现有 `apps/web/test` 中未发现覆盖切换 Build 命座后指标显示/隐藏的专门断言。
- 后续：增加一条选择 C5/C6 Build、分别检查伤害和辅助指标列表的 Web 集成流程，复用既有 API 边界测试，不为每个角色复制。

### 4.3 注册表检查与相关包集成回归

状态：**验证设施已存在，本阶段候选待运行验收**。

- `packages/content/package.json` 的 build、test、typecheck 均先执行 `registries:check`。
- Analyzer 的累计命座/事件/治疗系统测试及上述 API 测试已有；Web 专门流程须先补齐。
- 本次是源码清账，没有运行这些命令；后续应对最终候选统一运行相关包完整测试并保留实际结果。

### 5.1 全仓 typecheck/test/build

状态：**最终候选待验收，不是缺实现任务**。

- 根目录已有对应命令；本轮没有重新运行，不将其他版本的通过记录转作新命座迁移候选的通过证据。
- 在语义缺口、内容迁移及相关包验证完成后，与新第 10.2 项共用一次候选全仓验收；无需每次纯台账更新重跑全仓。

### 5.2 OpenSpec strict、diff 与 status

状态：**最终候选待验收，不是缺实现任务**。

- 本轮仅使用 `openspec status` 和 `openspec instructions apply` 核对规划及任务；这不等同于 strict 验证，也不证明实现完成。
- 规划、类型、内容、测试全部稳定后，与第 10.2 项共用一次 `openspec validate complete-cumulative-constellation-semantics --strict`、`git diff --check` 和工作区检查。
- 只记录实际结果，不凭任务年龄勾选；归档、提交、推送和部署仍等待独立授权。

## 2026-10-22 后续验收

- **2.5 已完成**：早柚 C6 作为真实消费者，使用 `min(0.002 × 最终精通, 4)` 增加同一次貉貉攻击的攻击倍率。
  系统矩阵覆盖 C5/C6、精通上限两侧、砂糖分享后的精通及基础区轨迹；不增加独立伤害或普通增伤。
- **2.6 已完成**：纳西妲 A1 读取当前队伍所有成员的分享前最终精通最大值，25%、上限250由固定参数读取，
  仅实际前台受益。双分享不反馈放大。烟绯 A4 使用显式父事件最终暴击率、封顶0..1，独立追加段自己暴击但不继承蒸发/融化。
  已通过真实场景矩阵及无效事件引用审计；不把固定概率用例作为本能力验收。
- **4.2 已完成**：Web 新增 C5→C6→C5 的伤害/辅助指标显隐交互；API 现有伤害/辅助低命座绕过检查通过，
  新增五郎 C3拒绝、C4合格治疗、C6不合格时保留潜在值与条件的HTTP用例。
- **4.3、5.1、5.2 已完成本批验收**：修复初轮回归后，统一typecheck/test/build与OpenSpec strict/diff均通过。
  Analyzer667、API194等最终结果及缓存说明记入 `implementation-evidence.md`；当前批已有实际门禁证据。
- **3.1—3.3 及第8—10节仍未整体完成**：全角色审阅不能由20名角色的声明迁移代替，
  后续内容变更仍须按既定边界验证；本批门禁通过不等于127个角色/形态全部机制已经实现。
