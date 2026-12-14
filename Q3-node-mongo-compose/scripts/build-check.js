// "Build" step: make sure every source file compiles and the app can be created.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const files = fs.readdirSync(path.join(__dirname, '..', 'src')).map((f) => path.join('src', f));
for (const f of files) {
  execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });
  console.log(`compiled OK: ${f}`);
}
require('../src/app');
console.log('Build successful');
