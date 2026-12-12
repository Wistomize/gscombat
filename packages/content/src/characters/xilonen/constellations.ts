import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/xilonen.json"
const normalActionId = "xilonen.constellation.6.evernight_blessing.normal_attack.first_hit"

/** Source-owned constellation declarations; existing active preparations remain explicit selections. */
export const xilonenConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Xilonen", rank: 1 },
    clauses: [
      { id: "xilonen.c1.resource-duration", summary: "夜魂和燃素消耗降低30%，夜魂时间限制延长45%。",
        status: "out_of_scope", evidence: [`${source}#c1`],
        reason: "资源消耗与持续时间不改变当前单次指标，不模拟完整循环。" },
      { id: "xilonen.c1.interruption-resistance", summary: "源音采样激活时，附近当前场上角色抗打断能力提高。",
        status: "out_of_scope", evidence: [`${source}#c1`],
        reason: "抗打断不改变当前伤害、治疗或减抗数值，未建立受击操作模拟。" }
    ]
  },
  {
    source: { characterId: "Xilonen", rank: 2 },
    clauses: [
      { id: "xilonen.c2.geo-sample-always-active", summary: "岩元素源音采样始终激活；火水冰雷不足两人时也保留岩元素减抗。",
        status: "implemented", evidence: [`${source}#c2`, "至少两人时沿用已有源音采样减抗，避免重复叠加。"],
        execution: { actionEffects: [{
          activation: "automatic",
          condition: { elements: ["pyro", "hydro", "cryo", "electro"], kind: "team_element_count", maximum: 1, minimum: 0 },
          id: "xilonen.constellation.2.geo.always_active.resistance_reduction",
          label: "献予灼原的五重奏 · C2 岩元素原音采样始终保持活跃（岩元素抗性降低）",
          source: { characterId: "Xilonen", kind: "character", minimumSourceConstellation: 2 },
          target: "enemyResistanceReduction", targetFilter: { elements: ["geo"] },
          value: { kind: "talent_parameter", parameter: { groupId: "skill", id: "source-sample-resistance-reduction",
            parameterIndex: 1, source: "talent", talentSlot: "skill" } }
        }] } },
      { id: "xilonen.c2.geo-recipient-damage-bonus", summary: "岩采样激活时，附近所有岩元素角色造成的伤害提高50%。",
        status: "implemented", evidence: [`${source}#c2`],
        execution: { actionEffects: [{
          activation: "automatic",
          id: "xilonen.constellation.2.geo.damage_bonus",
          label: "献予灼原的五重奏 · C2 岩元素原音采样（造成的伤害提高50%）",
          source: { characterId: "Xilonen", kind: "character", minimumSourceConstellation: 2 },
          target: "damageBonus", targetFilter: { recipientNativeElements: ["geo"] },
          value: { kind: "fixed", value: 0.5 }
        }] } },
      { id: "xilonen.c2.pyro-recipient-attack", summary: "火采样激活时，附近所有火元素角色攻击力提高45%。",
        status: "implemented", evidence: [`${source}#c2`],
        execution: { actionEffects: [{
          activation: "maximum_reachable",
          condition: { elements: ["pyro", "hydro", "cryo", "electro"], kind: "team_element_count", minimum: 2 },
          id: "xilonen.constellation.2.pyro.attack_percent",
          label: "献予灼原的五重奏 · C2 火元素原音采样（攻击力提高45%）",
          source: { characterId: "Xilonen", kind: "character", minimumSourceConstellation: 2 },
          target: "attackPercent", targetFilter: { recipientNativeElements: ["pyro"] },
          value: { kind: "fixed", value: 0.45 }
        }] } },
      { id: "xilonen.c2.hydro-recipient-hp", summary: "水采样激活时，附近所有水元素角色生命值上限提高45%。",
        status: "implemented", evidence: [`${source}#c2`],
        execution: { actionEffects: [{
          activation: "maximum_reachable",
          condition: { elements: ["pyro", "hydro", "cryo", "electro"], kind: "team_element_count", minimum: 2 },
          id: "xilonen.constellation.2.hydro.hp_percent",
          label: "献予灼原的五重奏 · C2 水元素原音采样（生命值上限提高45%）",
          source: { characterId: "Xilonen", kind: "character", minimumSourceConstellation: 2 },
          target: "hpPercent", targetFilter: { recipientNativeElements: ["hydro"] },
          value: { kind: "fixed", value: 0.45 }
        }] } },
      { id: "xilonen.c2.cryo-recipient-crit-damage", summary: "冰采样激活时，附近所有冰元素角色暴击伤害提高60%。",
        status: "implemented", evidence: [`${source}#c2`],
        execution: { actionEffects: [{
          activation: "maximum_reachable",
          condition: { elements: ["pyro", "hydro", "cryo", "electro"], kind: "team_element_count", minimum: 2 },
          id: "xilonen.constellation.2.cryo.crit_damage",
          label: "献予灼原的五重奏 · C2 冰元素原音采样（暴击伤害提高60%）",
          source: { characterId: "Xilonen", kind: "character", minimumSourceConstellation: 2 },
          target: "critDamage", targetFilter: { recipientNativeElements: ["cryo"] },
          value: { kind: "fixed", value: 0.6 }
        }] } },
      { id: "xilonen.c2.electro-energy-cooldown", summary: "雷采样激活时，附近雷元素角色恢复25点能量，爆发冷却缩短6秒。",
        status: "out_of_scope", evidence: [`${source}#c2`],
        reason: "回能与冷却不改变当前单次指标，不转换为充能效率或伤害倍率。" }
    ]
  },
  {
    source: { characterId: "Xilonen", rank: 3 },
    clauses: [{ id: "xilonen.c3.skill-level", summary: "音火锻淬等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c3`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }]
  },
  {
    source: { characterId: "Xilonen", rank: 4 },
    clauses: [
      { id: "xilonen.c4.blooming-blessing-base-damage", summary: "E后附近全队普攻、重击、下落基础伤害增加希诺宁最终防御的65%；所选单目标指标按各受益者完整6次额度扣除。",
        status: "implemented", evidence: [`${source}#c4`, "保留已有荣花之赐手选快照，不新增默认准备。"],
        execution: { actionEffects: [{
          activation: "active",
          hitQuota: { count: 6 },
          id: "xilonen.constellation.4.such_a_transfiguration.source_samples.normal_attack.base_damage",
          label: "午日的转轮 · C4 战技后荣花之赐（队伍普攻、重击与下落攻击基础伤害增加希诺宁防御力的65%）",
          source: { characterId: "Xilonen", kind: "character", minimumSourceConstellation: 4 },
          target: "baseDamageFlat", targetFilter: { attackKinds: ["normal", "charged", "plunge"] },
          value: { kind: "source_final_defense", multiplier: { kind: "fixed", value: 0.65 },
            sourceDefenseSnapshotEffectIds: ["xilonen.passive.portable_armored_sheath.after_nightsoul_burst.defense_percent"] }
        }] } },
      { id: "xilonen.c4.blooming-blessing-charges", summary: "荣花之赐跨动作持续15秒，多目标按命中人数消耗额度。",
        status: "out_of_scope", evidence: [`${source}#c4`, "2026-10-29用户批准仅当前单目标指标内部消耗。"],
        reason: "当前指标的独立6次额度已由同阶加值声明实现；不模拟指标之外的历史消耗、持续时间结束或多敌命中。" }
    ]
  },
  {
    source: { characterId: "Xilonen", rank: 5 },
    clauses: [{ id: "xilonen.c5.burst-level", summary: "豹烈律动等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c5`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }]
  },
  {
    source: { characterId: "Xilonen", rank: 6 },
    clauses: [
      { id: "xilonen.c6.evernight-normal-base-damage", summary: "夜魂期间冲刺、腾跃、普攻或下落进入永夜祝福；已维护的强化普攻首段追加300%自身最终防御基础伤害。",
        status: "implemented", evidence: [`${source}#c6`, "已有独立强化普攻指标；不附加到普通物理首段。"],
        execution: { actionEffects: [{
          activation: "automatic",
          id: "xilonen.constellation.6.evernight_blessing.normal_and_plunge.additive_defense_damage",
          label: "永夜的赐福 · C6 永夜祝福中普通攻击与下落攻击伤害追加300%防御力",
          source: { characterId: "Xilonen", kind: "character", minimumSourceConstellation: 6 },
          target: "matchedActionAdditiveDamageTerm",
          targetFilter: { actionIds: [normalActionId], attackKinds: ["normal", "plunge"], recipientSourceRelation: "source" },
          value: { coefficient: { kind: "fixed", value: 3 }, kind: "matched_action_additive_damage_term", scalingStat: "defense" }
        }], references: [
          { kind: "metric", metricId: normalActionId },
          { kind: "scenario_parameter", actionId: normalActionId, parameterId: "c6-evernight-blessing-current",
            field: "rangeBySourceConstellation", index: 0 }
        ] } },
      { id: "xilonen.c6.evernight-plunge-base-damage", summary: "永夜祝福中的夜魂下落攻击同样追加300%自身最终防御基础伤害。",
        status: "unimplemented", evidence: [`${source}#c6`],
        reason: "用户确认本批暂不新增永夜祝福高空下落指标；这份同段防御加值仍未计入下落，不能因已有强化普攻就报告整个普攻/下落条款完整。" },
      { id: "xilonen.c6.evernight-healing", summary: "祝福期间每1.5秒治疗附近全队，单跳为希诺宁最终防御的120%，不要求攻击命中。",
        status: "implemented", evidence: [`${source}#c6`],
        execution: {
          capabilities: [{ id: "xilonen.c6.healing", label: "六命前台强化期间治疗全队", kind: "healing",
            recipient: "party", sourceFieldPresence: "on_field", sustained: true, minimumSourceConstellation: 6 }],
          references: [{ kind: "metric", metricId: "xilonen.constellation.6.evernight_blessing.nearby_party.healing" }]
        } },
      { id: "xilonen.c6.evernight-resource-timeline", summary: "祝福持续5秒、每15秒至多获得一次；期间暂停夜魂计时，夜魂/燃素/体力不下降，夜魂满值也不结束加持。",
        status: "out_of_scope", evidence: [`${source}#c6`],
        reason: "当前只计算祝福内一次攻击或治疗，不模拟资源锁定、持续时间和触发间隔，不按次数放大单次值。" }
    ]
  }
]
