import { raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { describe, expect, it } from "vitest"

import {
  createSupportMetricContextDraft,
  getSupportMetricRecipientCandidates,
  validateSupportMetricContext
} from "../../features/calculation-setup/model"
import { webCatalog } from "../../lib/catalog"

describe("support metric recipient identity relations", () => {
  it("limits self metrics to their source and teammate metrics away from their source", () => {
    const sigewinne = webCatalog.characters.find((character) => character.characterId === "Sigewinne")!
    const selfMetric = sigewinne.supportMetrics.find((metric) => metric.recipientRequirements?.some(
      (requirement) => requirement.kind === "recipient_source_relation" && requirement.relation === "source"
    ))!
    const teammateMetric = sigewinne.supportMetrics.find((metric) => metric.recipientRequirements?.some(
      (requirement) => requirement.kind === "recipient_source_relation" && requirement.relation === "not_source"
    ))!
    const source: CharacterBuild = {
      ...structuredClone(raidenNationalBuiltinScenario.primary),
      buildId: "web.recipient-relation.sigewinne",
      characterId: "Sigewinne",
      weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "HuntersBow" }
    }
    const teammates = raidenNationalBuiltinScenario.teammates.slice(0, 2)
    const party = [source, ...teammates]

    expect(getSupportMetricRecipientCandidates(selfMetric, source, party).map((build) => build.buildId))
      .toEqual([source.buildId])
    expect(createSupportMetricContextDraft(selfMetric, source, party).recipient?.buildId).toBe(source.buildId)
    expect(getSupportMetricRecipientCandidates(teammateMetric, source, party).map((build) => build.buildId))
      .toEqual(teammates.map((build) => build.buildId))
    expect(createSupportMetricContextDraft(teammateMetric, source, party)).toEqual({})
    expect(createSupportMetricContextDraft(teammateMetric, source, [source, teammates[0]!]).recipient?.buildId)
      .toBe(teammates[0]!.buildId)
    expect(validateSupportMetricContext(teammateMetric, source, {}, [source]))
      .toBe("当前队伍没有符合该指标身份条件的受益角色")
  })
})
