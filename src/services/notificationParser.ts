const AMOUNT_REGEX = /\$[\d,]+\.?\d*/;
const AT_PATTERN = /you paid .* at (.+)/i;
const BULLET_PATTERN = /\$[\d,.]+\s+[•·]\s+(.+)/i;

export interface ParsedExpense {
  amount: string;
  merchant: string;
  timestamp: string;
}

export function parseNotification(
  title: string,
  body: string,
  receivedAt: Date
): ParsedExpense | null {
  const text = `${title}\n${body}`;
  const amountMatch = text.match(AMOUNT_REGEX);
  if (!amountMatch) return null;
  const amount = amountMatch[0];

  let merchant: string | null = null;

  const atMatch = text.match(AT_PATTERN);
  if (atMatch && atMatch[1]) {
    merchant = atMatch[1].trim().replace(/[.!?]+$/, '');
  }

  if (!merchant) {
    const bulletMatch = text.match(BULLET_PATTERN);
    if (bulletMatch && bulletMatch[1]) {
      merchant = bulletMatch[1].trim().replace(/[.!?]+$/, '');
    }
  }

  if (!merchant) {
    // Best-effort fallback: use title trimmed of any amount info
    const titleClean = title.replace(AMOUNT_REGEX, '').trim();
    merchant = titleClean.length > 0 ? titleClean : 'Unknown';
  }

  return {
    amount,
    merchant,
    timestamp: receivedAt.toISOString(),
  };
}

export function parseAmountToNumber(amount: string): number {
  const cleaned = amount.replace(/[^\d.]/g, '');
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
}
