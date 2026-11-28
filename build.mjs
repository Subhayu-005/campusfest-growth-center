// Bundles the React UI into ../app.js (the file served from the repository root).
// Usage: cd dev && npm install && node tools/build.mjs
import { build } from 'esbuild';
await build({ entryPoints: ['src/main.jsx'], bundle: true, minify: true, outfile: '../app.js', jsx: 'automatic', loader: { '.js': 'jsx' },
  define: { 'process.env.NODE_ENV': '"production"' }, target: ['es2020'], legalComments: 'none', logLevel: 'warning' });
console.log('built ../app.js');
