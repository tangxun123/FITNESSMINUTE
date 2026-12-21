const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// 仅求值不依赖 DOM 的顶层声明，测试与单文件页面共用配置。
function declaration(name) {
  const start = script.indexOf(`const ${name} = `);
  const end = script.indexOf(name === 'musicCurve' ? '\n});' : '\n};', start) + (name === 'musicCurve' ? 3 : 2);
  assert.ok(start >= 0 && end > start, name);
  return vm.runInNewContext(`${script.slice(start, end)}; ${name}`);
}

test('页面脚本和 DOM 标识', () => {
  new vm.Script(script);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test('动作、分类、演示、口令和乐谱相互匹配', () => {
  const { exercises, taxonomy } = declaration('DATA');
  const demo = declaration('DEMO');
  const scores = declaration('scores');
  const cues = declaration('voiceCues');
  const ids = new Set(exercises.map(e => e.id));
  assert.equal(ids.size, exercises.length);
  const goals = Object.values(taxonomy.goals).flat();
  for (const id of goals) assert.ok(ids.has(id), id);
  for (const [i, e] of exercises.entries()) {
    const { id, pattern } = e;
    assert.equal(e.index, i+1, id);
    assert.ok(goals.includes(id) && e.scenes.every(s => taxonomy.scenes.includes(s)), id);
    assert.equal(pattern.length, demo[id].steps.length, id);
    if (cues[id]) assert.equal(cues[id].length, pattern.length, id);
    const [, bpm, , , melody] = scores[id];
    assert.match(melody, /^[0-7-]+$/, id);
    const seconds = pattern.reduce((total, phase) => {
      assert.ok(phase.seconds > 0 && Number.isInteger(phase.seconds*bpm/60), id);
      return total + phase.seconds;
    }, 0);
    assert.equal(e.duration, seconds*e.reps, id);
    assert.equal(melody.length, seconds*bpm/60, id);
  }
});

test('音乐增益保持零点、增加中等音量并限制峰值', () => {
  const curve = declaration('musicCurve');
  const mid = (curve.length-1)/2;
  assert.equal(curve[mid], 0);
  assert.ok(curve[mid+mid/4] > .35);
  assert.ok(curve.every((v,i) => Math.abs(v) <= .91 && (!i || v >= curve[i-1])));
});
