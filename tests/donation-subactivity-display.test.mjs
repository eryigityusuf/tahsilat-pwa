import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../Scripts.html',import.meta.url),'utf8');
const start=source.indexOf('function collectionAccountingView');
const end=source.indexOf('function collectionChronologyKey',start);
assert.ok(start>0&&end>start,'Teberru alt faaliyet dönüştürücüsü bulunmalı.');

const context={
  state:{data:{pledges:[]}},
};
vm.createContext(context);
vm.runInContext(source.slice(start,end),context);

const direct=context.collectionAccountingView({direct:true,date:'2026-12-12',donationType:'GIDA',referenceType:'İHVAN',activity:'GENEL TEBERRU',amount:100});
assert.equal(direct.subActivity,'GIDA','Doğrudan teberrunun alt faaliyeti kendi bağış türünden okunmalı.');
assert.equal(direct.donationType,'İHVAN','Referans Nevi ayrı alanda korunmalı.');

const legacy=context.collectionAccountingView({direct:true,date:'2026-12-12',donationType:'PERSONEL',referenceType:'PERSONEL',activity:'GENEL TEBERRU',amount:100});
assert.equal(legacy.subActivity,'GENEL BAĞIŞ','Eski referans-nevi kayıtları alt faaliyet gibi gösterilmemeli.');

assert.match(source,/subActivity:source\.map\(r=>r\.a\.subActivity\)/,'Alt faaliyet sütun filtresi mevcut değerleri kullanmalı.');
assert.match(source,/column\.key==='subActivity'\?\['donationType','text'\]/,'Teberru alt faaliyeti toplu düzenlemede değiştirilebilmeli.');

console.log(JSON.stringify({directSubActivity:true,legacyFallback:true,columnFilter:true,bulkEdit:true,ok:true}));
