/** How the export writes counts it has already bucketed */
const BUCKETED = /^(under|less than)\s+\d+$/i

/** The exact count, or null when the export only gives a bucket (“Under 10”) */
export const parseFramedCount = (count: string): number | null => {
  if (BUCKETED.test(count.trim())) return null

  const value = Number(count.replace(/,/g, ""))
  return Number.isNaN(value) ? null : value
}

/**
 * Small counts read as a judgement in a celebratory email, so below a floor
 * they show as “<floor” (the same rule the email and Force use). The export
 * writes those as text (“Under 10”, “Less than 30”). Any other text is shown
 * as given rather than guessed at.
 */
export const formatFramedCount = ({
  count,
  floor,
}: {
  count: string
  floor: number
}): string => {
  if (BUCKETED.test(count.trim())) return `<${floor}`

  const value = parseFramedCount(count)

  if (value === null) return count
  if (value < floor) return `<${floor}`

  return value.toLocaleString("en-US")
}
