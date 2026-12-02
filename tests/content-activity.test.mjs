import test from 'node:test';
import assert from 'node:assert/strict';
import {koreaDay,parseActivity,calendarActivity,activityLevel} from '../src/lib/content-activity.mjs';
test('KST day, public source paths only, unique files per day',()=>{
  assert.equal(koreaDay('2026-06-30T15:00:00Z'),'2026-07-01');
  const data=parseActivity('DATE:2026-06-30T16:00:00Z\nsrc/content/docs/csharp.md\nsrc/styles/portal.css\nDATE:2026-07-01T00:00:00Z\nsrc/content/docs/csharp.md\nsrc/pages/blog/wpf-mvvm.astro\nDATE:2026-07-01T16:00:00Z\nsrc/pages/portal/projects/agv-rollout.astro');
  assert.deepEqual(data,{'2026-07-01':2,'2026-07-02':1});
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
