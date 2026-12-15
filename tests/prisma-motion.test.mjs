import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayhead,travelCurve} from '../app/prisma/playhead.js';
import {makeMesh} from '../app/prisma/mesh.js';

test('A fast swipe draws intermediate scenes and settles at the same time across refresh rates',()=>{
  const runs=[30,60,120].map(hz=>{
    const playhead=createPlayhead(7);
    let last=0;
    const samples=[];
    for(let i=1;i<=2*hz;i++){
      const position=playhead.advance(3,1/hz);
      assert.ok(position>=last&&position<=3);
      assert.ok(position-last<5.4/hz);
      if(i%(hz/30)===0)samples.push(position);
      last=position;
    }
    assert.equal(last,3);
    return samples;
  });
  for(const samples of runs.slice(1)){
    samples.forEach((value,i)=>assert.ok(Math.abs(value-runs[0][i])<.00001));
  }
});

test('Interrupted gestures brake, reverse, and never jump on resume',()=>{
  const playhead=createPlayhead(7);
  let current=playhead.reset(2);
  for(let i=0;i<8;i++)current=playhead.advance(3,1/60);
  assert.ok(playhead.advance(0,1/120)>current);
  for(let i=0;i<100;i++)current=playhead.advance(0,1/60);
  assert.equal(current,0);
  assert.ok(playhead.advance(7,3)<.18);
  assert.equal(playhead.reset(6),6);
  assert.equal(playhead.advance(6,1/60),6);
});

test('Button travel is monotone and has zero velocity at both ends',()=>{
  assert.equal(travelCurve(0),0);
  assert.equal(travelCurve(1),1);
  assert.ok(travelCurve(.0001)<1e-7&&1-travelCurve(.9999)<1e-7);
  for(let i=1;i<=100;i++)assert.ok(travelCurve(i/100)>travelCurve((i-1)/100));
});

test('Touch models reduce vertices by a quarter and keep the same material layout across all eight stops',()=>{
  const base=makeMesh(0,true,96);
  assert.equal(base.length,makeMesh(0,true).length*.75);
  for(let i=1;i<8;i++){
    const current=makeMesh(i,true,96);
    assert.equal(current.length,base.length);
    assert.ok(current.every(Number.isFinite));
    for(let j=6;j<base.length;j+=7)assert.equal(current[j],base[j]);
  }
});
