/**
 * Small counts read as a judgement in a celebratory email, so below a floor
 * they show as “<floor” (the same rule the email uses).
 */
export const formatFramedCount = ({
  count,
  floor,
}: {
  count: number
  floor: number
}): string => {
  if (count < floor) return `<${floor}`
  return count.toLocaleString("en-US")
}
