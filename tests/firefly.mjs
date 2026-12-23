// Exercise the game's gate generator at both ends of the speed curve.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const src = readFileSync('js/tools/arcade.js','utf8');
const section = (a,b) => src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const generate = new Function('points', `
  ${section('const GRAV = 255','function flyer')}
  let y, vy, obs, dist, score, sparks, trail, parts, boost, ms, Wu=60;
  const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
  ${section('const speed = () => 33','function scene')}
  ${section('let gate, nextPair','const flap =')}
  reset(); score=points;
  while(obs.length<60) addObs(obs.at(-1).x+52);
  return {obs, speed:speed(), GRAV,FLAP,VMAX,OW,HIT};
`);
for(const points of [0,15,60]){
  const {obs,speed,GRAV,FLAP,VMAX,OW,HIT}=generate(points);
  let pairs=0, direction=0;
  for(let i=1;i<obs.length;i++){
    const a=obs[i-1], b=obs[i], delta=b.gc-a.gc;
    if (i===11) assert.ok(Math.abs(delta)>32);
    if (Math.abs(delta)<=32) continue;
    assert.ok(i>=11);
    assert.notEqual(Math.sign(delta),direction);
    direction=Math.sign(delta); pairs++;
    // Starting at the first exit, find a path through the complete second gate.
    const dt=1/60, free=b.x-a.x-OW-2*HIT;
    let states=[[a.gc,0]];
    for(let frame=1;frame*dt*speed<=b.x-a.x;frame++){
      const next=new Map();
      for(const [y,v] of states) for(const impulse of [v,FLAP]){
        const vel=Math.min(VMAX,impulse+GRAV*dt), pos=y+vel*dt;
        if(pos<3||pos>86) continue;
        if(frame*dt*speed>=free && Math.abs(pos-b.gc)>b.gap/2-HIT) continue;
        next.set(Math.round(pos)*1000+Math.round(vel),[pos,vel]);
      }
      states=[...next.values()];
    }
    assert.ok(states.length>0);
    if(pairs===2) break;
  }
  assert.equal(pairs,2);
}
console.log('First ten gates, alternating pairs and both flight directions OK');
