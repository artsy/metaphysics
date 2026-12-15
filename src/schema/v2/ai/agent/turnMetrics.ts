import { error as logError } from "lib/loggers"
import { getStatsClient } from "lib/stats"
import type { AIAgentTurnCompletePayload } from "./types"

type Turn = Pick<AIAgentTurnCompletePayload, "message" | "stopReason">

/** How a turn ended, as the `outcome` tag on `ai_agent.turn`. */
export function turnOutcome({ message, stopReason }: Turn) {
  switch (stopReason) {
    case "aborted":
    case "error":
    case "max_iterations":
    case "rate_limited":
      return stopReason
    default:
      return message ? "ok" : "no_answer"
  }
}

/**
 * Counts finished turns in statsd, since Datadog can't see them otherwise
 * (the turn is a subscription and its logs go through `debug`). Never throws.
 */
export function recordTurnOutcome(turn: Turn): void {
  try {
    getStatsClient().increment("ai_agent.turn", 1, {
      outcome: turnOutcome(turn),
    })
  } catch (error) {
    logError("[aiAgentTurn] could not record the turn outcome", error)
  }
}
