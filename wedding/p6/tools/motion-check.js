// Paste into the page console in development. Measures sliding feet and sudden joint jumps, without drawing.
(async () => {
  p6.renderer.setAnimationLoop(null);
  const a = p6.actor, dt = 1 / 60, eye = p6.camera.position, V = a.at.constructor, bones = [];
  a.object.traverse((o) => o.isBone && bones.push(o));
  const Q = bones[0].quaternion.constructor, last = bones.map((b) => b.quaternion.clone()), was = bones.map(() => 0);
  const out = { slides: {}, jumps: [], hardest: {}, sunk: {}, seconds: 0 };
  const foot = (s) => a.joint(`toe.${s}`, new V());
  let label = '', prev = { L: foot('L'), R: foot('R') }; const rest = 0.045;
  const tick = (watch) => {
    a.update(dt, eye); out.seconds += dt;
    bones.forEach((b, i) => { const speed = last[i].angleTo(b.quaternion) / dt; const jolt = Math.abs(speed - was[i]); if (!/antenna|flap|sally/.test(b.name) && jolt > (out.hardest[label]?.[0] ?? 0)) out.hardest[label] = [+jolt.toFixed(1), b.name]; if (jolt > 22 && !/antenna|flap|sally/.test(b.name)) out.jumps.push([label, a.mode, b.name, +speed.toFixed(0)]); was[i] = speed; last[i].copy(b.quaternion); });
    for (const s of ['L', 'R']) { const now = foot(s), up = now.y - p6.hangar.place.ground(now.x, now.z); if ((!a.airborne || a.airborne < 0.01) && a.at.y < 1 && !/climb/.test(a.mode)) { const deep = +((rest - up) * 100).toFixed(1); if (deep > 1) { const seen = (out.sunk[label] ??= { cm: 0, frames: 0 }); seen.cm = Math.max(seen.cm, deep); seen.frames++; } }
      // A foot stands when the ball of it is at its lowest.
      if (watch && up < rest + 0.007 && prev[s].y - p6.hangar.place.ground(prev[s].x, prev[s].z) < rest + 0.007) { const m = (out.slides[watch] ??= { moved: 0, frames: 0 }); m.moved += Math.hypot(now.x - prev[s].x, now.z - prev[s].z); m.frames++; } prev[s] = now; }
  };
  const run = (name, seconds, watch) => { label = name; for (let t = 0; t < seconds; t += dt) tick(watch); };
  a.place(0, -8, 0); run('settle', 1); last.forEach((q, i) => q.copy(bones[i].quaternion)); out.jumps.length = 0;
  a.goTo(new V(0, 0, 6), false); run('start walking', 1.2); run('walk', 5, 'walk'); run('stop', 4);
  a.goTo(new V(0, 0, -20), true); run('turn and run', 2.2); run('run', 3, 'run'); run('stop running', 4);
  a.goTo(new V(0, 0, 0)); run('back', 9);
  const moves = a.moves.map((m) => m);
  a.circle(false); run('circle', 3); for (const m of moves) if (m.layer === 'upper') { a.act(m.id); run(`${m.id} while walking`, 4); } a.circle(true); run('walk to run', 3); a.jump(); run('running jump', 3); a.circle(true); run('stop', 3);
  a.jump(); run('standing jump', 3); for (const m of moves) if (m.layer !== 'climb' && m.layer !== 'roll') { a.act(m.id); run(m.id, 5); } a.startle(); run('startle', 2.5);
  if (a.flies) { a.fly(); run('take off and fly', 14); for (const m of moves) if (m.layer === 'upper' || m.layer === 'roll') { a.act(m.id); run(`${m.id} in the air`, 4); } a.fly(); run('land', 7); }
  for (const m of moves) if (m.layer === 'climb') { a.act(m.id); run('walk to the wall and climb', 20); out.top = [a.mode, +a.at.y.toFixed(2)]; a.goTo(new V(0, 0, 0)); run('leap down and walk away', 9); }
  run('idle and check', 16);
  for (const m of Object.values(out.slides)) m.cmPerSecond = +((m.moved / (m.frames * dt)) * 100).toFixed(1);
  const seen = {}; out.jumps = out.jumps.filter(([l, , b]) => !seen[l + b] && (seen[l + b] = 1)); out.ended = a.mode;
  return out;
})()
