const fs = require('fs');
const path = require('path');
const http = require('http');

const out = path.join(process.env.TEMP, 'vaneck-live.bundle.js');
const url =
  'http://127.0.0.1:8081/index.ts.bundle?platform=android&dev=true&minify=false';

http
  .get(url, (res) => {
    const chunks = [];
    res.on('data', (c) => chunks.push(c));
    res.on('end', () => {
      const buf = Buffer.concat(chunks);
      fs.writeFileSync(out, buf);
      const t = buf.toString('utf8');
      console.log('saved', out, 'len', t.length);

      const markers = [
        'native-clerk-module',
        'Native stub for react-dom',
        'react-dom.production.js',
        'clerk.native.js',
        'src/shims/react-dom.js',
        'src/shims/native-clerk-module.js',
      ];
      for (const m of markers) {
        console.log(m, t.includes(m) ? 'YES' : 'NO');
      }

      // Approximate Hermes "anonymous@NNNNN" often maps near module boundaries.
      // Dump modules around require of clerk / react-dom.
      const idx = t.indexOf('@clerk/expo/dist/index.js');
      console.log('clerk expo idx', idx);
      if (idx > 0) console.log(t.slice(Math.max(0, idx - 80), idx + 120));
    });
  })
  .on('error', (e) => {
    console.error('fetch failed', e.message);
    process.exit(1);
  });
