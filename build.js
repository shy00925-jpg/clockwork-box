// 소스 조각(src/*)을 하나의 index.html로 합친다:  node build.js
const fs = require('fs'), path = require('path');
const d = path.join(__dirname, 'src');
const out = fs.readdirSync(d).sort().map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('\n');
fs.writeFileSync(path.join(__dirname, 'index.html'), out);
console.log('index.html', (out.length / 1024).toFixed(1) + ' KB');
