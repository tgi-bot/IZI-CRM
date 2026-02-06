export function parsePricesByZone(pricesByZone: unknown): Record<string, number> {
  if (!pricesByZone) return {};

  if (typeof pricesByZone === 'string') {
    try {
      return JSON.parse(pricesByZone);
    } catch {
      return {};
    }
  }

  if (typeof pricesByZone === 'object') {
    return pricesByZone as Record<string, number>;
  }

  return {};
}

export function getAvailableZones(pricesByZone: Record<string, number>): string[] {
  return Object.keys(pricesByZone).filter(
    (zoneId) =>
      pricesByZone[zoneId] !== null &&
      pricesByZone[zoneId] !== undefined &&
      pricesByZone[zoneId]! > 0
  );
}
