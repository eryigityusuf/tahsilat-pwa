import assert from 'node:assert/strict';
import fs from 'node:fs';
import { makeRuntime, digest } from '../supabase/functions/tahsilat-api/runtime.mjs';
import { createBusiness } from '../supabase/functions/tahsilat-api/business.mjs';

const client=fs.readFileSync(new URL('../Scripts.html',import.meta.url),'utf8');
assert.match(client,/\['USD','EUR'\]/,'Döviz hesabı açılırken USD ve EUR seçilebilmeli.');
assert.match(client,/Euro mevcudu/,'Kasa özetinde Euro mevcudu ayrı gösterilmeli.');
assert.match(client,/\$\{currency\} miktarı × birim TL değeri ile toplam otomatik hesaplanır/,'Tahsilat formu seçilen döviz hesabının para birimini kullanmalı.');
assert.match(client,/function updateCollectionExchangeRate/,'Hesaplanan TL tahsilatı elle değiştirildiğinde efektif kur güncellenmeli.');
assert.match(client,/\$\('#fAmount'\)\.readOnly=false/,'Döviz tahsilatında TL karşılığı düzenlenebilir olmalı.');
assert.match(client,/function updateCashOpeningRate/,'Döviz hesabında manuel TL açılışı efektif kuru güncellemeli.');
assert.match(client,/\$\('#fCashOpening'\)\.readOnly=false/,'Döviz hesabının TL açılış bakiyesi düzenlenebilir olmalı.');
assert.match(client,/Açılış bakiyesi sıfır olabilir/,'Döviz hesabı formu sıfır açılışa izin verdiğini açıklamalı.');

const token='euro-fx-session';
const future=new Date(Date.now()+60_000).toISOString();
const session={userId:'USR-1',name:'Test Yönetici',email:'test@example.org',role:'YÖNETİCİ',references:[],reference:'',accessRevision:'',validatedAt:Date.now()};
function row(width,values={}){const result=Array(width).fill('');Object.entries(values).forEach(([index,value])=>result[Number(index)]=value);return result}
const sheets={
  'Kullanıcılar':[row(9,{0:'Kullanıcı ID'}),row(9,{0:'USR-1',1:'Test Yönetici',2:'test@example.org',3:'YÖNETİCİ',7:true})],
  'Bağış Türleri':[['Bağış Türü','Aktif'],['GENEL BAĞIŞ',true]],
  'Taahhütler':[row(22,{0:'Taahhüt ID'}),row(22,{0:'TAA-EUR',1:2026,2:'İHVAN',3:'EURO BAĞIŞÇISI',6:'TEST REFERANS',7:10000,8:0,9:10000,10:'Ödenmedi',11:'2026-11-01',15:'AKTİF',16:'BAĞIŞ',17:'GENEL BAĞIŞ'})],
  'Tahsilatlar':[row(30,{0:'Tahsilat ID'})],
  'Kasa Banka Hesapları':[row(10,{0:'Hesap ID'}),row(10,{0:'HSP-EUR',1:'Euro Kasa',2:'DÖVİZ',3:0,4:true,6:'2026-11-01',7:'EUR',8:0,9:0}),row(10,{0:'HSP-NAKIT',1:'Nakit Kasa',2:'KASA',3:1000,4:true,6:'2026-11-01'})],
  'Hesap Transferleri':[row(19,{0:'Transfer ID'})],
  'İşlem Günlüğü':[row(6,{0:'Zaman'})]
};
['Referans Hedefleri','Borçlar','Borç Geri Ödemeleri','Personel Aylık Planları','Personel Ödemeleri','Personel Ödeme Hareketleri','Öğretmen Aylık Planları','Öğretmen Ödemeleri','Öğretmen Ödeme Hareketleri','Cari Giderler','Cari Ödeme Hareketleri','Fiş Giderleri','Öğrenci Ödeme Planları','Muhasebe Aktarımları','Kullanıcı Tercihleri'].forEach(name=>{if(!sheets[name])sheets[name]=[[name+' başlık']]});
const snapshot={initialized:true,revision:1,sheets,sizes:Object.fromEntries(Object.entries(sheets).map(([name,rows])=>[name,rows.length])),props:{TAHSILAT_DB_ID:'supabase',TAHSILAT_DATA_REVISION:'1'},cache:{[digest('session:'+token)]:{value:JSON.stringify(session),expires_at:future}}};
const runtime=makeRuntime(snapshot);
const business=createBusiness(runtime);

business.call('saveCashAccount',[token,{name:'Yeni Euro Hesabı',type:'DÖVİZ',openingBalance:0,currency:'EUR',openingForeign:100,openingRate:0,note:'Sıfır EUR açılışı'}]);
business.call('saveCollection',[token,{pledgeId:'TAA-EUR',amount:3475,date:'2026-11-29',method:'Banka',accountId:'HSP-EUR',currency:'EUR',foreignAmount:100,exchangeRate:35,note:'Elle düzenlenmiş Euro tahsilatı'}]);
business.call('saveAccountTransfer',[token,{sourceAccountId:'HSP-EUR',targetAccountId:'HSP-NAKIT',amount:1750,date:'2026-11-29',sourceForeign:50,sourceRate:35,note:'Euro kasadan nakde aktarım'}]);

const patches=runtime.patch().rows;
const newAccount=patches.find(x=>x.sheet==='Kasa Banka Hesapları'&&x.cells?.[1]==='Yeni Euro Hesabı')?.cells;
const collection=patches.find(x=>x.sheet==='Tahsilatlar'&&x.row_number===2)?.cells;
const transfer=patches.find(x=>x.sheet==='Hesap Transferleri'&&x.row_number===2)?.cells;
assert.equal(newAccount?.[7],'EUR','Yeni döviz hesabı EUR olarak kaydedilmeli.');
assert.equal(newAccount?.[8],100,'Euro açılış mevcudu korunmalı.');
assert.equal(newAccount?.[3],0,'Euro hesabında sıfır TL açılışı kaydedilmeli.');
assert.equal(newAccount?.[9],0,'Sıfır TL açılışında efektif kur sıfır olabilmeli.');
assert.equal(collection?.[22],'EUR','Euro tahsilatının para birimi kaydedilmeli.');
assert.equal(collection?.[23],100,'Euro tahsilatının döviz tutarı kaydedilmeli.');
assert.equal(collection?.[24],34.75,'Elle düzenlenen TL karşılığı efektif kura dönüştürülmeli.');
assert.equal(collection?.[7],3475,'Euro tahsilatında elle düzenlenen TL karşılığı işlenmeli.');
assert.equal(transfer?.[8],50,'Euro hesabından çıkan döviz miktarı kaydedilmeli.');

const data=business.call('getAppData',[token,{}]);
const euro=data.cash.accounts.find(x=>x.id==='HSP-EUR');
assert.equal(euro.currency,'EUR');
assert.equal(euro.foreignCollected,100);
assert.equal(euro.foreignBalance,50);
assert.equal(euro.balance,1725);
const transferMovement=data.cash.movements.find(x=>x.id===transfer[0]+'-OUT');
assert.equal(transferMovement?.currency,'EUR','Euro hesabı aktarımı ekstrede EUR olarak görünmeli.');

console.log(JSON.stringify({euroAccount:true,euroCollection:true,euroTransfer:true,foreignBalance:euro.foreignBalance,ok:true}));
