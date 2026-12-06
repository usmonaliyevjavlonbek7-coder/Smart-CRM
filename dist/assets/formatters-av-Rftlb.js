var e=`import { DayOfWeek } from '../types';

export const UZ_DAYS: DayOfWeek[] = [
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
  'Yakshanba',
];

export const UZ_WEEKDAYS_SHORT: Record<DayOfWeek, string> = {
  Dushanba: 'Du',
  Seshanba: 'Se',
  Chorshanba: 'Ch',
  Payshanba: 'Pa',
  Juma: 'Ju',
  Shanba: 'Sh',
  Yakshanba: 'Ya',
};

const UZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return \`\${y}-\${m}-\${d}\`;
}

export function getOffsetDateISO(offsetDays: number, baseISO?: string): string {
  const base = baseISO ? new Date(\`\${baseISO}T12:00:00\`) : new Date();
  base.setDate(base.getDate() + offsetDays);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return \`\${y}-\${m}-\${d}\`;
}

export function getUzDayOfWeek(dateISO: string): DayOfWeek {
  const d = new Date(\`\${dateISO}T12:00:00\`);
  const jsDay = d.getDay(); // 0 = Sunday, 1 = Monday ...
  const map: Record<number, DayOfWeek> = {
    0: 'Yakshanba',
    1: 'Dushanba',
    2: 'Seshanba',
    3: 'Chorshanba',
    4: 'Payshanba',
    5: 'Juma',
    6: 'Shanba',
  };
  return map[jsDay];
}

export function formatUzDate(dateISO: string): string {
  if (!dateISO) return '—';
  const parts = dateISO.split('T')[0].split('-');
  if (parts.length !== 3) return dateISO;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(year) || Number.isNaN(monthIdx) || Number.isNaN(day)) return dateISO;
  return \`\${day}-\${UZ_MONTHS[monthIdx] || ''}, \${year}\`;
}

export function formatUzShortDate(dateISO: string): string {
  if (!dateISO) return '—';
  const parts = dateISO.split('T')[0].split('-');
  if (parts.length !== 3) return dateISO;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return \`\${day}-\${(UZ_MONTHS[monthIdx] || '').slice(0, 3)}\`;
}

export function formatUzDateTime(isoTimestamp: string): string {
  if (!isoTimestamp) return '—';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  const datePart = formatUzDate(
    \`\${d.getFullYear()}-\${String(d.getMonth() + 1).padStart(2, '0')}-\${String(d.getDate()).padStart(2, '0')}\`
  );
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return \`\${datePart} · \${hh}:\${mm}\`;
}

export function formatUzPhone(input: string): string {
  const digits = input.replace(/\\D/g, '');
  if (digits.length === 12 && digits.startsWith('998')) {
    return \`+998 \${digits.slice(3, 5)} \${digits.slice(5, 8)} \${digits.slice(8, 10)} \${digits.slice(10, 12)}\`;
  }
  if (digits.length === 9) {
    return \`+998 \${digits.slice(0, 2)} \${digits.slice(2, 5)} \${digits.slice(5, 7)} \${digits.slice(7, 9)}\`;
  }
  return input.trim();
}

export function normalizeUzPhoneInput(raw: string): string {
  const digits = raw.replace(/\\D/g, '');
  let local = digits;
  if (digits.startsWith('998')) {
    local = digits.slice(3);
  }
  local = local.slice(0, 9);
  if (!local) return '+998 ';
  const p1 = local.slice(0, 2);
  const p2 = local.slice(2, 5);
  const p3 = local.slice(5, 7);
  const p4 = local.slice(7, 9);
  return ['+998', p1, p2, p3, p4].filter(Boolean).join(' ');
}

export function isValidUzPhone(phone: string): boolean {
  const digits = phone.replace(/\\D/g, '');
  return (digits.length === 12 && digits.startsWith('998')) || digits.length === 9;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return \`\${prefix}_\${crypto.randomUUID()}\`;
  }
  return \`\${prefix}_\${Date.now().toString(36)}_\${Math.random().toString(36).slice(2, 9)}\`;
}

// Deterministic fast hash for local demo credentials (works in both HTTP & HTTPS)
export function hashPasswordSync(password: string): string {
  const salt = 'smartmiz_uz_2026_salt_';
  const str = salt + password;
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (
    'smz_' +
    (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0')
  );
}

export function getInitials(firstName: string, lastName?: string): string {
  const a = (firstName || '').trim().charAt(0).toUpperCase();
  const b = (lastName || '').trim().charAt(0).toUpperCase();
  return \`\${a}\${b}\` || 'SM';
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\\n') || str.includes(';')) {
      return \`"\${str.replace(/"/g, '""')}"\`;
    }
    return str;
  };
  const csvContent =
    '\\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : \`\${filename}.csv\`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function timesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const a1 = timeToMinutes(startA);
  const a2 = timeToMinutes(endA);
  const b1 = timeToMinutes(startB);
  const b2 = timeToMinutes(endB);
  return a1 < b2 && b1 < a2;
}
`;export{e as default};