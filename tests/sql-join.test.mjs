import test from 'node:test';
import assert from 'node:assert/strict';
import {joinRows,demoDevices,demoStatuses} from '../src/lib/sql-join.mjs';
test('inner joins matching rows',()=>assert.deepEqual(joinRows(demoDevices,demoStatuses,'INNER'),[['D01','D01','AGV','Running'],['D02','D02','Stocker','Alarm']]));
test('outer joins preserve the correct unmatched side',()=>{
  assert.deepEqual(joinRows(demoDevices,demoStatuses,'LEFT').at(-1),['D03',null,'Conveyor',null]);
  assert.deepEqual(joinRows(demoDevices,demoStatuses,'RIGHT').at(-1),[null,'D04',null,'Idle']);
  assert.equal(joinRows(demoDevices,demoStatuses,'FULL OUTER').length,4);
});
test('duplicates multiply matches, NULL does not match NULL',()=>{
  const left=[{id:'A',name:'one'},{id:'A',name:'two'},{id:null,name:'unknown'}];
  const right=[{id:'A',status:'X'},{id:'A',status:'Y'},{id:null,status:'unknown'}];
  assert.equal(joinRows(left,right,'INNER').length,4);
  assert.equal(joinRows(left,right,'FULL OUTER').length,6);
  assert.deepEqual(joinRows([],right,'LEFT'),[]);
  assert.equal(joinRows([],right,'RIGHT').length,3);
  assert.throws(()=>joinRows(left,right,'CROSS'),RangeError);
});
