// Bundles the React UI into public/assets/app.js (no build step needed on Vercel).
import { build } from '/opt/npm-tools/node_modules/esbuild/lib/main.js';
await build({ entryPoints: ['src/main.jsx'], bundle: true, minify: true, outfile: 'public/assets/app.js', jsx: 'automatic', loader: { '.js': 'jsx' },
  nodePaths: ['/opt/npm-tools/node_modules'], define: { 'process.env.NODE_ENV': '"production"' }, target: ['es2020'], legalComments: 'none', logLevel: 'warning' });
console.log('built');
