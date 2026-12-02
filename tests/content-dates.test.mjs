import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHistory,formatKoreanDate} from '../src/lib/content-dates.mjs';
test('uses oldest and newest source commits, not build date',()=>{
  assert.deepEqual(parseHistory('2026-12-02T06:00:00Z\n2026-11-30T09:00:00+09:00\n'),{createdAt:'2026-11-30T09:00:00+09:00',updatedAt:'2026-12-02T06:00:00Z'});
  assert.equal(parseHistory(''),null);
  assert.throws(()=>parseHistory('not a date'));
});
test('formats timestamps in Korea time across midnight',()=>{
  assert.equal(formatKoreanDate('2026-12-01T18:05:00Z'),'2026.12.02 03:05 KST');
  assert.equal(formatKoreanDate('2026-12-02T00:00:00+09:00'),'2026.12.02 00:00 KST');
});
