import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { skirkBurstActionId, skirkBurstReadyParameter, skirkBurstResourceParameter, skirkC1CrystalBladeActionId,
  skirkC6RetaliationActionId, skirkCrossingProviders, skirkNormalActionId } from "./preparation.js"

export { skirkC1CrystalBladeActionId, skirkC6RetaliationActionId } from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/skirk.json"
const formulaSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Skirk/index.tsx"

/** All cumulative ranks own their execution; resource defaults are read-only team-qualified preparations. */
export const skirkConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Skirk", rank: 1 }, clauses: [{
    id: "skirk.c1.void-rift-crystal-blade", summary: "解锁理外之理后，每汲取一枚裂隙造成500%攻击力的独立冰元素重击伤害。",
    status: "implemented", evidence: [`${source}#c1`, formulaSource,
      "用户确认在七相一闪及极恶技·尽窗口汲取；整段校验突破一和冰反应能力，不凭命座生成裂隙。"],
    execution: { references: [
      { kind: "event", actionId: skirkC1CrystalBladeActionId, eventId: "void-rift-crystal-blade" },
      { kind: "scenario_parameter", actionId: skirkC1CrystalBladeActionId, parameterId: "c1-void-rift-absorbed", field: "rangeBySourceConstellation", index: 0 },
      { kind: "metric", metricId: skirkC1CrystalBladeActionId }
    ] }
  }] },
  { source: { characterId: "Skirk", rank: 2 }, clauses: [
    { id: "skirk.c2.additional-serpent-subtlety", summary: "施放极恶技·闪额外获得10点蛇之狡谋；无裂隙时从45点变为55点。",
      status: "implemented", evidence: [`${source}#c2`, "无裂隙仅准备5点额外资源；没有额外施放或循环假设。"],
      execution: { references: [
        { kind: "prepared_parameter", actionId: skirkBurstActionId, parameterId: skirkBurstResourceParameter.id, index: 0 },
        { kind: "prepared_parameter", actionId: skirkBurstActionId, parameterId: skirkBurstReadyParameter.id, index: 0 }
      ] } },
    { id: "skirk.c2.burst-serpent-subtlety-cap", summary: "极恶技·灭的额外资源上限由12点提高至22点。",
      status: "implemented", evidence: [`${source}#c2`, formulaSource,
        "可达时汲取三枚裂隙，按22点加入本体攻击系数后乘A4；不把资源加给C6独立协同。"],
      execution: { references: [
        { kind: "prepared_parameter", actionId: skirkBurstActionId, parameterId: skirkBurstResourceParameter.id, index: 2 }
      ] } },
    { id: "skirk.c2.seven-phase-after-extinction-attack", summary: "七相一闪期间施放极恶技·尽后12.5秒内攻击提高70%，退出清除。",
      status: "implemented", evidence: [`${source}#c2`, "用户确认N5、C1晶刃及C6受伤反击均默认特殊Q已准备，仅本人真实前台生效。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "skirk.constellation.2.into_the_abyss.after_havoc_extinction.attack_percent",
        label: "坠渊 · C2 极恶技·尽后七相一闪期间攻击力提高70%",
        source: { characterId: "Skirk", kind: "character", minimumSourceConstellation: 2 }, requiresSourceOnField: true,
        target: "attackPercent", targetFilter: { actionIds: [skirkNormalActionId, skirkC1CrystalBladeActionId, skirkC6RetaliationActionId],
          recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.7 }
      }] } }
  ] },
  { source: { characterId: "Skirk", rank: 3 }, clauses: [{ id: "skirk.c3.burst-level",
    summary: "极恶技·灭等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Skirk", rank: 4 }, clauses: [{ id: "skirk.c4.deaths-crossing-attack",
    summary: "解锁万流归寂后，1/2/3层死河渡断分别提供10%/20%/40%攻击。", status: "implemented",
    evidence: [`${source}#c4`, "与A4共用同一合格队友selector；来源自己的队伍准备，不借用受益角色的参数或前台属性。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "skirk.constellation.4.fractured_flow.maximum_deaths_crossing.attack_percent",
      label: "流断 · C4 按合格水冰队友数获得攻击力加成",
      source: { characterId: "Skirk", kind: "character", minimumSourceAscension: 4, minimumSourceConstellation: 4 },
      target: "attackPercent", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "qualified_provider_count_lookup", selector: skirkCrossingProviders, values: [0, 0.1, 0.2, 0.4] }
    }] }
  }] },
  { source: { characterId: "Skirk", rank: 5 }, clauses: [{ id: "skirk.c5.skill-level",
    summary: "极恶技·闪等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Skirk", rank: 6 }, clauses: [
    { id: "skirk.c6.void-rift-sever-preparation",
      summary: "汲取裂隙获得极恶技·斩，最多3层，每层持续15秒。", status: "out_of_scope", evidence: [`${source}#c6`],
      reason: "层数准备由下列三分支的突破一与反应能力门槛落实；不另模拟持续时间、跨动作消耗或资源账本。" },
    { id: "skirk.c6.damage-taken-retaliation", summary: "七相一闪受伤消耗一层，造成三段各180%攻击的冰元素重击伤害。",
      status: "implemented", evidence: [`${source}#c6`, formulaSource, "用户已确认保留三段受伤反击指标；必须突破一且有可准备裂隙。"],
      execution: { references: [
        { kind: "event", actionId: skirkC6RetaliationActionId, eventId: "damage-taken-retaliation-three-hits" },
        { kind: "scenario_parameter", actionId: skirkC6RetaliationActionId, parameterId: "c6-damage-taken-retaliation-ready", field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: skirkC6RetaliationActionId }
      ] } },
    { id: "skirk.c6.normal-coordinated-attacks", summary: "第三或第五拳消耗一层，产生三段各180%攻击的冰元素普攻协同。",
      status: "implemented", evidence: [`${source}#c6`, formulaSource,
        "保留N5合计三协同，独立乘动态A4并吃凋尽；不新增N3指标。"],
      execution: { references: ["first", "second", "third"].map(position => ({
        kind: "event" as const, actionId: skirkNormalActionId,
        eventId: `skirk.constellation.6.to_the_source.seven_phase_flash.fifth_hit.${position}_coordinated_attack`
      })) } },
    { id: "skirk.c6.burst-coordinated-attacks", summary: "极恶技·灭消耗全部极恶技·斩，每层造成750%攻击的冰元素爆发协同伤害。",
      status: "implemented", evidence: [`${source}#c6`, formulaSource,
        "保持单斩加三协同范围；每段独立乘动态A4，不吃本体蛇之狡谋或C2特殊Q加攻。"],
      execution: { references: ["first", "second", "third"].map(position => ({
        kind: "event" as const, actionId: skirkBurstActionId,
        eventId: `skirk.constellation.6.to_the_source.havoc_ruin.maximum_sever_stacks.${position}_coordinated_attack`
      })) } },
    { id: "skirk.c6.incoming-damage-reduction", summary: "受伤消耗极恶技·斩时，本次受到的伤害降低80%。",
      status: "out_of_scope", evidence: [`${source}#c6`], reason: "不计算承受伤害，不把减伤折算成造成伤害。" }
  ] }
]

export const skirkConstellationProjection = projectCombatConstellations(skirkConstellations)
