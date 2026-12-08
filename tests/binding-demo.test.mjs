import test from 'node:test';
import assert from 'node:assert/strict';
import {initialBinding,bindingChange} from '../src/lib/binding-demo.mjs';
test('OneWay forwards notified source updates, not target edits',()=>{
  let s=bindingChange(initialBinding(),'source','Running');
  assert.equal(s.target,'Running');
  s=bindingChange(s,'target','Edited');
  assert.equal(s.source,'Running');
  s=bindingChange(s,'source','Alarm');
  assert.equal(s.target,'Alarm');
});
test('TwoWay propagates both directions',()=>{
  let s=bindingChange(initialBinding('TwoWay'),'target','Idle');
  assert.equal(s.source,'Idle');
  s=bindingChange(s,'source','Running');
  assert.equal(s.target,'Running');
});
test('OneTime ignores later source changes until rebind',()=>{
  let s=bindingChange(initialBinding('OneTime'),'source','Running');
  assert.equal(s.target,'Ready');
  s=bindingChange(s,'mode','OneTime');
  assert.equal(s.target,'Running');
});
test('notification is distinct from mode, reset restores baseline',()=>{
  let s=bindingChange(initialBinding('TwoWay'),'notify',false);
  s=bindingChange(s,'source','Alarm');
  assert.equal(s.target,'Ready');
  s=bindingChange(s,'target','Input');
  assert.equal(s.source,'Input');
  assert.deepEqual(bindingChange(s,'reset'),initialBinding('TwoWay'));
  assert.throws(()=>bindingChange(s,'mode','Unknown'),RangeError);
});
