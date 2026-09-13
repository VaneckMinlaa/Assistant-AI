const fs = require('fs');
const http = require('http');
const path = require('path');

const out = path.join(process.env.TEMP, 'vaneck-live2.bundle.js');
const url =
  'http://127.0.0.1:8081/index.ts.bundle?platform=android&dev=true&minify=false';

http
  .get(url, (res) => {
    const chunks = [];
    res.on('data', (c) => chunks.push(c));
    res.on('end', () => {
      const t = Buffer.concat(chunks).toString('utf8');
      fs.writeFileSync(out, t);
      console.log('len', t.length, 'lines', t.split('\n').length);

      const marker = '@clerk/clerk-js/dist/clerk.native.js';
      const i = t.indexOf(marker);
      console.log('clerk.native marker', i);
      if (i < 0) {
        console.log('NO clerk.native in bundle');
        return;
      }
      const start = t.lastIndexOf('__d(function', i);
      const head = t.slice(start, start + 500);
      console.log('--- module head ---');
      console.log(head);
      console.log('---');
      console.log(
        'babel helpers in head:',
        /@babel\/runtime\/helpers/.test(head),
      );
      console.log('webpack IIFE in head:', head.includes('!function'));

      // Map hermes-ish line 122497
      const lines = t.split('\n');
      const n = 122497;
      console.log('--- around', n, '---');
      console.log(
        lines
          .slice(n - 8, n + 8)
          .map((l, idx) => n - 8 + idx + ': ' + l.slice(0, 160))
          .join('\n'),
      );
    });
  })
  .on('error', (e) => {
    console.error(e.message);
    process.exit(1);
  });
