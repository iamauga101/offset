/**
 * Utility & Formatting Helpers (Pure Functions - No DOM dependency)
 */

export function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

export function escapeHtml(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function newId(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 10000).toString(36)}`;
}

export function formatBaht(amount, maxDigits = 2) {
    return Number(amount || 0).toLocaleString('th-TH', {
        minimumFractionDigits: 0,
        maximumFractionDigits: maxDigits
    });
}

export function formatMoney(amount) {
    return '฿' + Number(amount || 0).toLocaleString('th-TH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

export function formatInt(num) {
    return Math.round(Number(num || 0)).toLocaleString('th-TH');
}

export function inchToCm(inch) {
    return Number(inch || 0) * 2.54;
}

export function cmToMm(cm) {
    return Number(cm || 0) * 10;
}

export function mmToCm(mm) {
    return Number(mm || 0) / 10;
}

export const SIZE_STR_RE = /^\d+(\.\d+)?x\d+(\.\d+)?$/;

export function parseSizeStr(sizeStr, fallbackW = 0, fallbackL = 0) {
    if (typeof sizeStr !== 'string' || !SIZE_STR_RE.test(sizeStr.trim())) {
        return { w: fallbackW, l: fallbackL };
    }
    const [w, l] = sizeStr.trim().split('x').map(Number);
    return { w, l };
}

export function parsePlateMm(name) {
    const match = String(name || '')
        .replace(/,/g, '')
        .match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*mm/i);
    return match ? { w: Number(match[1]), l: Number(match[2]) } : { w: 0, l: 0 };
}

export function isValidNonNegativeNumber(v) {
    return v !== null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v)) && Number(v) >= 0;
}
