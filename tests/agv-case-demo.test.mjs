import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyDemo,summarizeDays,missionDemo,wakeDemo} from '../src/lib/agv-case-demo.mjs';
test('mission demo holds on each unmet condition and completes only with all conditions satisfied',()=>{
 assert.equal(missionDemo({ready:false,occupied:false,liftReady:true}).node,0);
 assert.equal(missionDemo({ready:true,occupied:true,liftReady:true}).node,1);
 assert.equal(missionDemo({ready:true,occupied:false,liftReady:false}).node,2);
 assert.equal(missionDemo({ready:true,occupied:false,liftReady:true}).state,'COMPLETE');
});
test('replay separates failure, prototype and final solution',()=>{
 assert.equal(wakeDemo('broken').state,'NO RESPONSE');
 assert.equal(wakeDemo('bridge').state,'PROTOTYPE');
 assert.match(wakeDemo('bridge').logs.at(-1),/미배포/);
 assert.equal(wakeDemo('fixed').state,'OK');
});
test('synthetic production dashboard reconciles daily and shift totals',()=>{
 const s=summarizeDays(dailyDemo);
 assert.equal(s.days,8);
 assert.equal(s.total,s.shiftA+s.shiftB);
 assert.equal(s.total,595);
 assert.equal(s.average,74.375);
 assert.equal(s.peak,84);
});
