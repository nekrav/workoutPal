const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const formatDate = (value: unknown): string => {
  if (!value) return '—';
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const formatDateTime = (value: unknown): string => {
  if (!value) return '—';
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

/**
 * Registers the Handlebars helpers the admin views use. Kept tiny and pure so
 * the templates stay logic-light.
 */
export function registerHbsHelpers(hbs: {
  registerHelper: (name: string, fn: (...args: any[]) => any) => void;
}): void {
  hbs.registerHelper('eq', (a: unknown, b: unknown) => a === b);
  hbs.registerHelper('gt', (a: number, b: number) => Number(a) > Number(b));
  hbs.registerHelper('includes', (list: unknown, value: unknown) =>
    Array.isArray(list) ? list.includes(value) : false,
  );
  hbs.registerHelper('number', (value: unknown) =>
    Number(value ?? 0).toLocaleString('en-US'),
  );
  hbs.registerHelper('formatDate', formatDate);
  hbs.registerHelper('formatDateTime', formatDateTime);
  hbs.registerHelper('secondsToMinutes', (seconds: unknown) =>
    Math.max(1, Math.round(Number(seconds ?? 0) / 60)),
  );
  hbs.registerHelper('joinLines', (list: unknown) =>
    Array.isArray(list) ? list.join('\n') : '',
  );
  hbs.registerHelper('joinComma', (list: unknown) =>
    Array.isArray(list) ? list.join(', ') : '',
  );
  hbs.registerHelper('weekdays', (days: unknown) => {
    if (!Array.isArray(days) || days.length === 0) return 'Never';
    if (days.length === 7) return 'Every day';
    return days.map((day: number) => WEEKDAY_NAMES[day] ?? '?').join(', ');
  });
}
