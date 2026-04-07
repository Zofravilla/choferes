import { parseISO, isBefore, differenceInDays, startOfDay } from 'date-fns';

/**
 * Checks the status of a given date formatted as YYYY-MM-DD
 * Returns: 'expired' | 'ok' | 'neutral'
 */
export function getDateStatus(dateString) {
  if (!dateString) return 'neutral';
  if (String(dateString).startsWith('MONO')) return 'ok';
  
  const targetDate = startOfDay(parseISO(dateString));
  const today = startOfDay(new Date());

  if (isNaN(targetDate)) return 'expired';

  if (isBefore(targetDate, today)) {
    return 'expired';
  }

  return 'ok';
}

/**
 * Formats a date from YYYY-MM-DD to DD/MM/YYYY for display
 */
export function formatDateDisplay(dateString) {
  if (!dateString) return '-';
  const parts = dateString.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateString;
}

/**
 * Formats an ISO datetime string to DD/MM/YY - HH:mmhs
 */
export function formatDateTimeDisplay(isoString) {
  if (!isoString) return 'Sin datos';
  try {
    const date = parseISO(isoString);
    if (isNaN(date.getTime())) return '-';
    
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${day}/${month}/${year} - ${hours}:${minutes}hs`;
  } catch (e) {
    return '-';
  }
}
