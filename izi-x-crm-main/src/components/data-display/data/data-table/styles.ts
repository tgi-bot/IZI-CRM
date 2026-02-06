export function getAlignClass(align?: 'left' | 'center' | 'right'): string {
  switch (align) {
    case 'center':
      return 'text-center';
    case 'right':
      return 'text-end';
    default:
      return 'text-start';
  }
}

export function getStickyHeaderClass(sticky?: 'left' | 'right'): string {
  if (!sticky) return '';

  return sticky === 'left' ? 'sticky left-0' : 'sticky right-0';
}

export function getStickyCellClass(sticky?: 'left' | 'right'): string {
  if (!sticky) return '';

  return sticky === 'left' ? 'sticky left-0' : 'sticky right-0';
}
