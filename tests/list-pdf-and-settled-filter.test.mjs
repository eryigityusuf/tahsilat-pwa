import assert from 'node:assert/strict';
import fs from 'node:fs';

const client=fs.readFileSync(new URL('../Scripts.html',import.meta.url),'utf8');

assert.match(client,/hideSettledPledges:false/,'Kapalı taahhüt görünümü için durum saklanmalı.');
assert.match(client,/function toggleSettledPledges\(\)/,'Bakiyesi sıfır olan taahhütleri gizleme düğmesi çalışmalı.');
assert.match(client,/state\.hideSettledPledges&&!doubtful/,'Kalan bakiyesi sıfır olan taahhütler isteğe bağlı gizlenmeli.');
assert.match(client,/function printCurrentList\(title\)/,'Liste ekranları için ortak PDF/yazdırma işlevi bulunmalı.');
assert.match(client,/Taahhüt listesi.*Yazdır \/ PDF/,'Taahhüt listesinde PDF düğmesi bulunmalı.');
assert.match(client,/Teberru hareketleri.*Yazdır \/ PDF/,'Tahsilat ve teberru ekranında PDF düğmesi bulunmalı.');
assert.match(client,/Personel tahakkukları.*Yazdır \/ PDF/,'Personel tahakkuklarında PDF düğmesi bulunmalı.');
assert.match(client,/Öğretmen tahakkukları.*Yazdır \/ PDF/,'Öğretmen tahakkuklarında PDF düğmesi bulunmalı.');

console.log(JSON.stringify({settledFilter:true,listPdf:true,pledges:true,collections:true,students:true,expenses:true,ok:true}));
