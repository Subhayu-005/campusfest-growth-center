// Bundles the React UI into app.js. Usage: npm install && npm run bundle
import { build } from 'esbuild';
await build({ entryPoints: ['main.jsx'], bundle: true, minify: true, outfile: 'app.js', jsx: 'automatic', loader: { '.js': 'jsx' },
  define: { 'process.env.NODE_ENV': '"production"' }, target: ['es2020'], legalComments: 'none', logLevel: 'warning' });
console.log('built app.js');
