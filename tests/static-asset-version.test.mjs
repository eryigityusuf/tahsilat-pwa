import assert from 'node:assert/strict';
import fs from 'node:fs';

const builder=fs.readFileSync(new URL('../build-static.mjs',import.meta.url),'utf8');
const styleVersion=builder.match(/styles\.css\?v=(\d+)/)?.[1];
const scriptVersion=builder.match(/app\.js\?v=(\d+)/)?.[1];

assert.ok(styleVersion,'Stil dosyasının önbellek sürümü tanımlı olmalı.');
assert.ok(scriptVersion,'Uygulama dosyasının önbellek sürümü tanımlı olmalı.');
assert.equal(styleVersion,scriptVersion,'Stil ve uygulama dosyaları aynı sürümü kullanmalı; aksi halde tarayıcı eski tasarımı gösterebilir.');

console.log(JSON.stringify({styleVersion,scriptVersion,cacheBustAligned:true,ok:true}));
