import { buildSync } from 'esbuild'; import fs from 'fs';
const js = buildSync({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', write: false }).outputFiles[0].text.replaceAll('</script', '<\\/script');
fs.writeFileSync('index.html', fs.readFileSync('page.html', 'utf8').replace('/*GAME*/', () => js)); console.log('index.html', fs.statSync('index.html').size);
