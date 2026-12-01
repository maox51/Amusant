export interface DailyReading { date: string; readings: number }

const shortDate = new Intl.DateTimeFormat('es-NI', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const dayLabel = (date: string) => shortDate.format(new Date(date + 'T00:00:00Z'));
