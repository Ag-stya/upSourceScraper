/**
 * Auto-calculate current experience based on captured value + elapsed time.
 * If someone had "17y" when captured 6 months ago, returns "17y 6m"
 */
export function calculateCurrentExperience(capturedExp: string, capturedAt?: Date | string): string {
  if (!capturedExp) return '';
  if (!capturedAt) return capturedExp;

  const captureDate = new Date(capturedAt);
  if (isNaN(captureDate.getTime())) return capturedExp;

  const now = new Date();
  const elapsedMs = now.getTime() - captureDate.getTime();
  const elapsedMonths = Math.floor(elapsedMs / (1000 * 60 * 60 * 24 * 30.44));

  if (elapsedMonths < 1) return capturedExp;

  // Parse captured experience: "17y", "4y 2m", "17y 6m", "5 years", etc.
  const match = capturedExp.match(/(\d+)\s*y(?:(?:ea)?rs?)?\s*(?:(\d+)\s*m)?/i);
  if (!match) return capturedExp;

  let years = parseInt(match[1]);
  let months = parseInt(match[2] || '0');

  months += elapsedMonths;
  years += Math.floor(months / 12);
  months = months % 12;

  const result = months > 0 ? `${years}y ${months}m` : `${years}y`;
  return `${result} (auto-updated)`;
}
