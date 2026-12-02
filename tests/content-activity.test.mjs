import test from 'node:test';
import assert from 'node:assert/strict';
import {koreaDay,parseActivity,calendarActivity,activityLevel} from '../src/lib/content-activity.mjs';
test('counts each unique commit once by KST author date',()=>{
  assert.equal(koreaDay('2026-06-30T15:00:00Z'),'2026-07-01');
  const a='a'.repeat(40),b='b'.repeat(40),c='c'.repeat(40);
  const data=parseActivity([a+'\t2026-06-30T16:00:00Z',b+'\t2026-07-01T00:00:00Z',a+'\t2026-06-30T16:00:00Z',c+'\t2026-07-01T16:00:00Z',''].join('\n'));
  assert.deepEqual(data,{'2026-07-01':2,'2026-07-02':1});
  assert.deepEqual(parseActivity(''),{});
  assert.throws(()=>parseActivity('invalid record'));
});
test('calendar places weekdays, excludes future dates, keeps leap years',()=>{
  const data=calendarActivity({'2024-01-01':2,'2024-02-29':3,'2024-03-01':99},'2024-02-29');
  assert.equal(data.weeks.flatMap(w=>w.days).length,366);
  assert.equal(data.weeks[0].days[0].row,1);
  assert.equal(data.total,5);assert.equal(data.activeDays,2);
  assert.equal(data.weeks.at(-1).cumulative,5);
  assert.equal(data.months.length,12);
  assert.equal(data.weeks.flatMap(w=>w.days).find(d=>d.date==='2024-03-01').future,true);
  assert.deepEqual([0,1,3,7,8].map(activityLevel),[0,1,2,3,4]);
});
