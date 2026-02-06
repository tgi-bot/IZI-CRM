export function mapEnumStrict<E extends string, V>(map: Record<E, V>, value: E): V {
  const result = map[value];

  if (result === undefined) throw new Error(`Unexpected enum value: ${value}`);

  return result;
}
