import { getCharacterConstellationCoverage } from "@gscombat/analyzer"
import {
  ApiErrorResponseSchema, CharacterConstellationsParamsSchema, CharacterConstellationsQuerySchema,
  CharacterConstellationsResponseSchema,
  type ApiErrorResponse, type CharacterConstellationsParams, type CharacterConstellationsQuery,
  type CharacterConstellationsResponse
} from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import type { FastifyInstance } from "fastify"

import { serializeCharacterConstellations } from "../serializers/constellations.js"

/** Serves one character/form on demand; no complete text inventory is added to the startup catalog. */
export function registerCharacterConstellationRoutes(app: FastifyInstance, gameData: GameDataRepository): void {
  app.get<{
    Params: CharacterConstellationsParams
    Querystring: CharacterConstellationsQuery
    Reply: CharacterConstellationsResponse | ApiErrorResponse
  }>("/v1/characters/:characterId/constellations", {
    schema: {
      params: CharacterConstellationsParamsSchema, querystring: CharacterConstellationsQuerySchema,
      response: { 200: CharacterConstellationsResponseSchema, 400: ApiErrorResponseSchema, 404: ApiErrorResponseSchema }
    }
  }, async (request, reply) => {
    const { characterId } = request.params
    const { travelerElement, constellation = 0 } = request.query
    if ((characterId === "Traveler") !== (travelerElement !== undefined)) {
      return reply.code(400).send({ code: "invalid_request", message: "旅行者必须指定元素；其他角色不能指定旅行者元素" })
    }
    const coverage = getCharacterConstellationCoverage(gameData, characterId, travelerElement)
    if (!coverage) return reply.code(404).send({ code: "character_not_found", message: "角色不存在" })
    return serializeCharacterConstellations(coverage, constellation, gameData.getManifest().gameVersion)
  })
}
