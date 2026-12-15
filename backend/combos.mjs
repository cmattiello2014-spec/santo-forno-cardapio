// Combos com arte e disponibilidade por data no horário de Brasília.
export function comboAvailable(product, day) {
  return product.category !== 'combos' || (product.active !== false && product.availableOn <= day && day <= (product.availableUntil || product.availableOn));
}

export function comboEndDate(start, period) {
  if (!validComboDate(start) || !['day','days2','days3','days4','days5','week','month'].includes(period)) return null;
  const d = new Date(start + 'T12:00:00Z');
  if (/^days[2-5]$/.test(period)) d.setUTCDate(d.getUTCDate() + Number(period.slice(-1)) - 1);
  if (period === 'week') d.setUTCDate(d.getUTCDate() + 6);
  if (period === 'month') {
    const original = d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(original, last)); d.setUTCDate(d.getUTCDate() - 1);
  }
  return d.toISOString().slice(0,10);
}

export function validComboDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseComboImage(value) {
  if (typeof value !== 'string' || value.length > 1200000) return null;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;
  let bytes;
  try { bytes = atob(match[2]); } catch { return null; }
  const signature = match[1] === 'jpeg' ? bytes.charCodeAt(0) === 255 && bytes.charCodeAt(1) === 216 && bytes.charCodeAt(2) === 255
    : match[1] === 'png' ? bytes.slice(0, 8) === '\x89PNG\r\n\x1a\n'
    : bytes.slice(0, 4) === 'RIFF' && bytes.slice(8, 12) === 'WEBP';
  return signature && bytes.length <= 850000 ? { mime: 'image/' + match[1], base64: match[2] } : null;
}
