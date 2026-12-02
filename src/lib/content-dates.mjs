import { execFileSync } from 'node:child_process';

// Git history is the persistent source of dates, independent of build time.
// Follow renames; do not substitute the current time for an unknown creation date.
const cache = new Map();
export function parseHistory(history) {
  const dates = history.trim().split(/\r?\n/).filter(Boolean);
  if (!dates.length) return null;
  if (dates.some(date => !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(date) || !Number.isFinite(Date.parse(date))))
    throw new Error('Invalid Git content timestamp');
  return { createdAt: dates.at(-1), updatedAt: dates[0] };
}
export function contentDates(path) {
  if (cache.has(path)) return cache.get(path);
  const result = parseHistory(execFileSync('git', ['log','--follow','--format=%aI','--',path], { encoding:'utf8', cwd:process.cwd() }));
  if (!result && process.env.CI) throw new Error('No committed history for '+path);
  cache.set(path,result);
  return result;
}
export function formatKoreanDate(date) {
  const parts = new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).formatToParts(new Date(date));
  const value = Object.fromEntries(parts.map(({type,value})=>[type,value]));
  return value.year+'.'+value.month+'.'+value.day+' '+value.hour+':'+value.minute+' KST';
}
