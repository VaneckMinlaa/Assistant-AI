const fs = require('fs');
const t = fs.readFileSync(process.env.TEMP + '/vaneck-live.bundle.js', 'utf8');
const marker = '@clerk/clerk-js/dist/clerk.native.js';
const i = t.indexOf(marker);
const start = t.lastIndexOf('__d(function', i);
// Get dependency map from end of module
const endSlice = t.slice(i - 50, i + marker.length + 30);
console.log('module end:', endSlice);

const m = t.slice(start, i + marker.length + 80).match(/\},(\d+),\[([^\]]+)\],"/);
if (!m) {
  // search after marker
  const after = t.slice(i, i + 200);
  console.log('after marker', after);
  const m2 = after.match(/\},(\d+),\[([^\]]+)\]/);
  console.log('m2', m2 && m2[0].slice(0, 200));
} else {
  const deps = m[2].split(',').map((s) => s.trim());
  console.log('clerk module id', m[1], 'first deps', deps.slice(0, 12));
  for (let d = 0; d < Math.min(8, deps.length); d++) {
    const id = deps[d];
    const re = new RegExp(`\\},(${id}),\\[([^\\]]*)\\],"([^"]+)"\\)`);
    const hit = t.match(re);
    console.log('dep', d, 'id', id, '->', hit && hit[3]);
  }
}

// Show how first helper is used at runtime - any top-level call of _superPropGet(
const bodyStart = t.slice(start, start + 3000);
const calls = bodyStart.match(/_superPropGet\(/g);
console.log('superPropGet calls in first 3k of module body', calls && calls.length);
