// node build.js  ->  index.html (the page) + 3d/ (photo to 3D, loaded only when a visitor adds a photo). Needs: npm i esbuild
const fs = require('fs'), { transformSync } = require('esbuild');
const rd = f => fs.readFileSync(__dirname + '/src/' + f, 'utf8');
const min = (f, loader) => transformSync(rd(f), { loader, minify: true, target: ['safari15', 'chrome100'], charset: 'utf8' }).code.trim();
const js = () => transformSync(rd('app.js').replace('/*HOME3D*/', () => rd('home3d.js').replace('/*PLANTS3D*/', () => rd('plants3d.js')).replace('/*SIM3D*/', () => rd('sim3d.js'))), { loader: 'js', minify: true, target: ['safari15', 'chrome100'], charset: 'utf8' }).code.trim();
const html = rd('index.html').replace(/\n\s*/g, '\n').replace(/\{\{(\w+)\}\}/g, (_, k) =>
  k === 'css' ? min('style.css', 'css') : k === 'js' ? js()
  : k === 'scale' || k === 'convoy' ? rd(k + '.svg')
  : 'data:image/webp;base64,' + fs.readFileSync(`${__dirname}/src/img/${k}.webp`, 'base64'));
fs.writeFileSync(__dirname + '/index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
