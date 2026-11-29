import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makeRuntime, digest } from '../supabase/functions/tahsilat-api/runtime.mjs';
import { createBusiness } from '../supabase/functions/tahsilat-api/business.mjs';

const client=fs.readFileSync(new URL('../Scripts.html',import.meta.url),'utf8');
for(const name of ['GRAM ALTIN (24 AYAR)','GRAM ALTIN (22 AYAR)','ÇEYREK ALTIN','YARIM ALTIN','TAM ALTIN','CUMHURİYET ALTINI','ATA ALTIN','REŞAT ALTIN','HAMİT ALTIN'])assert.match(client,new RegExp(name.replace(/[()]/g,'\\$&')),name+' seçilebilir olmalı.');
assert.match(client,/TRACKED_ASSET_ACCOUNT_TYPES=\['DÖVİZ','ALTIN'\]/,'Altın hesabı izlenen yatırım hesabı olmalı.');
assert.match(client,/isTrackedAssetType\(account\?\.type\)/,'Altın tahsilatında miktar ve birim değer alanları açılmalı.');

const token='gold-session';
const future=new Date(Date.now()+60_000).toISOString();
const session={userId:'USR-1',name:'Test Yönetici',email:'test@example.org',role:'YÖNETİCİ',references:[],reference:'',accessRevision:'',validatedAt:Date.now()};
function row(width,values={}){const result=Array(width).fill('');Object.entries(values).forEach(([index,value])=>result[Number(index)]=value);return result}
const sheets={
  'Kullanıcılar':[row(9,{0:'Kullanıcı ID'}),row(9,{0:'USR-1',1:'Test Yönetici',2:'test@example.org',3:'YÖNETİCİ',7:true})],
  'Bağış Türleri':[['Bağış Türü','Aktif'],['GENEL BAĞIŞ',true]],
  'Taahhütler':[row(22,{0:'Taahhüt ID'}),row(22,{0:'TAA-GOLD',1:2026,2:'İHVAN',3:'ALTIN BAĞIŞÇISI',6:'TEST REFERANS',7:50000,8:0,9:50000,10:'Ödenmedi',11:'2026-11-01',15:'AKTİF',16:'BAĞIŞ',17:'GENEL BAĞIŞ'})],
  'Tahsilatlar':[row(30,{0:'Tahsilat ID'})],
  'Kasa Banka Hesapları':[row(10,{0:'Hesap ID'}),row(10,{0:'HSP-GOLD',1:'Çeyrek Altın',2:'ALTIN',3:20000,4:true,6:'2026-11-01',7:'ÇEYREK ALTIN',8:2,9:10000}),row(10,{0:'HSP-NAKIT',1:'Nakit Kasa',2:'KASA',3:1000,4:true,6:'2026-11-01'})],
  'Hesap Transferleri':[row(19,{0:'Transfer ID'})],
  'İşlem Günlüğü':[row(6,{0:'Zaman'})]
};
['Referans Hedefleri','Borçlar','Borç Geri Ödemeleri','Personel Aylık Planları','Personel Ödemeleri','Personel Ödeme Hareketleri','Öğretmen Aylık Planları','Öğretmen Ödemeleri','Öğretmen Ödeme Hareketleri','Cari Giderler','Cari Ödeme Hareketleri','Fiş Giderleri','Öğrenci Ödeme Planları','Muhasebe Aktarımları','Kullanıcı Tercihleri'].forEach(name=>{if(!sheets[name])sheets[name]=[[name+' başlık']]});
const snapshot={initialized:true,revision:1,sheets,sizes:Object.fromEntries(Object.entries(sheets).map(([name,rows])=>[name,rows.length])),props:{TAHSILAT_DB_ID:'supabase',TAHSILAT_DATA_REVISION:'1'},cache:{[digest('session:'+token)]:{value:JSON.stringify(session),expires_at:future}}};
const runtime=makeRuntime(snapshot);
const business=createBusiness(runtime);

business.call('saveCashAccount',[token,{name:'22 Ayar Gram Altın',type:'ALTIN',openingBalance:30000,currency:'GRAM ALTIN (22 AYAR)',openingForeign:10,openingRate:3200,note:'Yatırım altını'}]);
business.call('saveCollection',[token,{pledgeId:'TAA-GOLD',amount:11000,date:'2026-11-29',method:'Altın',accountId:'HSP-GOLD',currency:'ÇEYREK ALTIN',foreignAmount:1,exchangeRate:10000,note:'Bir çeyrek altın'}]);
business.call('saveAccountTransfer',[token,{sourceAccountId:'HSP-GOLD',targetAccountId:'HSP-NAKIT',amount:10000,date:'2026-11-29',sourceForeign:1,sourceRate:10000,note:'Altını nakit kasaya aktar'}]);

const patches=runtime.patch().rows;
const newAccount=patches.find(x=>x.sheet==='Kasa Banka Hesapları'&&x.cells?.[1]==='22 Ayar Gram Altın')?.cells;
const collection=patches.find(x=>x.sheet==='Tahsilatlar'&&x.row_number===2)?.cells;
const transfer=patches.find(x=>x.sheet==='Hesap Transferleri'&&x.row_number===2)?.cells;
assert.equal(newAccount?.[7],'GRAM ALTIN (22 AYAR)');
assert.equal(newAccount?.[8],10);
assert.equal(newAccount?.[9],3000,'Manuel TL açılışı efektif birim değere dönüşmeli.');
assert.equal(collection?.[22],'ÇEYREK ALTIN');
assert.equal(collection?.[23],1);
assert.equal(collection?.[24],11000,'Manuel TL tahsilatı efektif altın birim değerine dönüşmeli.');
assert.equal(transfer?.[8],1,'Altın hesabından çıkan miktar kaydedilmeli.');

const data=business.call('getAppData',[token,{}]);
const gold=data.cash.accounts.find(x=>x.id==='HSP-GOLD');
assert.equal(gold.currency,'ÇEYREK ALTIN');
assert.equal(gold.foreignCollected,1);
assert.equal(gold.foreignBalance,2);
assert.equal(gold.balance,21000);
const transferMovement=data.cash.movements.find(x=>x.id===transfer[0]+'-OUT');
assert.equal(transferMovement?.currency,'ÇEYREK ALTIN','Altın aktarımı ekstrede altın türüyle görünmeli.');

console.log(JSON.stringify({goldAccount:true,goldCollection:true,goldTransfer:true,foreignBalance:gold.foreignBalance,ok:true}));
