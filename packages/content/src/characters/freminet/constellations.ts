import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/freminet.json"

const reactionPreparation: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
    kind: "reaction_trigger", reactionFamily: "any", provider: "source", recipient: "source",
    elements: ["cryo"], counterpartElements: ["hydro", "electro"]
  } },
  explanation: "本人冰附着可与水或雷队友配合时，默认此前已触发冰冻、碎冰或超导类反应并叠满，仍处于6秒窗口；仅本人受益、退场保留，不以仅火队友融化或队友独立反应代替。"
}

/** Owns cumulative ranks; the maintained damage action remains one level-four Pressure hit. */
export const freminetConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Freminet", rank: 1 }, clauses: [{ id: "freminet.c1.pressure-hit-crit-rate",
    summary: "高压粉碎的暴击率提高15%。", status: "implemented", evidence: [`${source}#c1`],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "freminet.constellation.1.dream_of_the_sea_and_foam.pressurized_floe.level_4.crit_rate",
      label: "深水与泡沫之梦 · C1 四阶高压粉碎暴击率提高15%",
      source: { characterId: "Freminet", kind: "character", minimumSourceConstellation: 1 },
      target: "critRate", critRateScope: "hit",
      targetFilter: {
        actionIds: ["freminet.skill.pressurized_floe.level_4.physical_damage"],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 0.15 }
    }] }
  }] },
  { source: { characterId: "Freminet", rank: 2 }, clauses: [{ id: "freminet.c2.pressure-energy-restoration",
    summary: "高压粉碎回复2点元素能量，四阶替换为3点。", status: "out_of_scope", evidence: [`${source}#c2`],
    reason: "直接回能不等于充能效率，不改变当前四阶单次伤害；不模拟能量循环，不把2与3叠加。"
  }] },
  { source: { characterId: "Freminet", rank: 3 }, clauses: [{ id: "freminet.c3.normal-level",
    summary: "普通攻击·洑流剑等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "normal", value: 3 }] }
  }] },
  { source: { characterId: "Freminet", rank: 4 }, clauses: [{ id: "freminet.c4.reaction-full-stack-attack",
    summary: "本人触发冰冻、碎冰、超导或星超导后，每层攻击提高9%，持续6秒，最多2层，每0.3秒触发一次。",
    status: "implemented", evidence: [`${source}#c4`, "用户确认本人冰附着与水/雷队友具备反应条件时默认此前叠满两层；不模拟叠层时序。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "freminet.constellation.4.dance_of_the_snowy_moon_and_flute.reaction.full_stacks.attack_percent",
      label: "雪月与芦笛之舞 · C4 本人冰反应准备满2层（攻击力提高18%）",
      source: { characterId: "Freminet", kind: "character", minimumSourceConstellation: 4 },
      lifecycle: reactionPreparation,
      target: "attackPercent", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.18 }
    }] }
  }] },
  { source: { characterId: "Freminet", rank: 5 }, clauses: [{ id: "freminet.c5.skill-level",
    summary: "浮冰增压等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Freminet", rank: 6 }, clauses: [{ id: "freminet.c6.reaction-full-stack-crit-damage",
    summary: "本人触发上述反应后，每层暴击伤害提高12%，持续6秒，最多3层，每0.3秒触发一次。",
    status: "implemented", evidence: [`${source}#c6`, "用户确认与C4共用本人反应资格，默认此前满三层；旧ID保留、显式旧选择不能重复或绕过反应资格。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "freminet.constellation.6.moment_of_waking_and_resolve.reaction.full_stacks.crit_damage",
      label: "梦晓与决意之刻 · C6 触发冻结、碎冰、超导或星超导后满3层（暴击伤害提升36%）",
      source: { characterId: "Freminet", kind: "character", minimumSourceConstellation: 6 },
      lifecycle: reactionPreparation,
      target: "critDamage",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.36 }
    }] }
  }] }
]

export const freminetConstellationProjection = projectCombatConstellations(freminetConstellations)
