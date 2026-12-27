/** -586 → "586 BC", 30 → "AD 30" */
export const yearLabel = (year: number) => (year < 0 ? `${-year} BC` : `AD ${year}`);

/** -2100, -1876 → "2100 to 1876 BC"; -4, 100 → "4 BC to AD 100" */
export const yearSpan = (from: number, to: number) => (from < 0 && to < 0 ? `${-from} to ${-to} BC` : `${yearLabel(from)} to ${yearLabel(to)}`);
