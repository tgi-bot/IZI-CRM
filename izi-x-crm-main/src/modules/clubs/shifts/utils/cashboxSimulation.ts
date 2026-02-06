/**
 * Temporary test helper to emulate communication with a connected cashbox.
 * Always resolves successfully after a short delay to simulate device discovery.
 *
 * TODO: replace with real cashbox API integration.
 */
const DEFAULT_HANDSHAKE_DELAY_MS = 2000;

export type CashboxSimulationAction =
  | 'open-shift'
  | 'close-shift'
  | 'interim-report'
  | 'collection'
  | 'payment';

export async function simulateCashboxHandshake(
  _action: CashboxSimulationAction,
  delay: number = DEFAULT_HANDSHAKE_DELAY_MS
): Promise<void> {
  // TODO: remove simulation and integrate with real cashbox provider.
  await new Promise((resolve) => setTimeout(resolve, delay));
}
