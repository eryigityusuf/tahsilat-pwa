import assert from 'node:assert/strict';
import { makeRuntime, digest } from '../supabase/functions/tahsilat-api/runtime.mjs';
import { createBusiness } from '../supabase/functions/tahsilat-api/business.mjs';

const token='receivable-session';
const future=new Date(Date.now()+60_000).toISOString();
const session={userId:'USR-1',name:'Test Yönetici',email:'test@example.org',role:'YÖNETİCİ',references:[],reference:'',accessRevision:'',validatedAt:Date.now()};
function row(width,values){const result=Array(width).fill('');Object.entries(values).forEach(([index,value])=>result[Number(index)]=value);return result}
const sheets={
  'Kullanıcılar':[row(13,{0:'Kullanıcı ID'}),row(13,{0:'USR-1',1:'Test Yönetici',2:'test@example.org',3:'YÖNETİCİ',7:true})],
  'Kasa Banka Hesapları':[row(10,{0:'Hesap ID'}),row(10,{0:'KASA-1',1:'Nakit Kasa',2:'KASA',3:10000,4:true})],
  'Taahhütler':[row(22,{0:'Taahhüt ID'})],
  'Tahsilatlar':[row(30,{0:'Tahsilat ID'})],
  'Alacaklar':[row(12,{0:'Alacak ID'})],
  'Alacak Tahsilatları':[row(10,{0:'Hareket ID'})],
  'İşlem Günlüğü':[row(6,{0:'Zaman'})]
};
['Bağış Türleri','Referans Hedefleri','Hesap Transferleri','Borçlar','Borç Geri Ödemeleri','Personel Aylık Planları','Personel Ödemeleri','Personel Ödeme Hareketleri','Öğretmen Aylık Planları','Öğretmen Ödemeleri','Öğretmen Ödeme Hareketleri','Cari Giderler','Cari Ödeme Hareketleri','Fiş Giderleri','Öğrenci Ödeme Planları','Muhasebe Aktarımları','Kullanıcı Tercihleri'].forEach(name=>{if(!sheets[name])sheets[name]=[[name+' başlık']]});
const snapshot={initialized:true,revision:1,sheets,sizes:Object.fromEntries(Object.entries(sheets).map(([name,rows])=>[name,rows.length])),props:{TAHSILAT_DB_ID:'supabase',TAHSILAT_DATA_REVISION:'1'},cache:{[digest('session:'+token)]:{value:JSON.stringify(session),expires_at:future}}};
const runtime=makeRuntime(snapshot);
const business=createBusiness(runtime);
const created=business.call('saveReceivable',[token,{institution:'Örnek Kurum',amount:3000,date:'2026-12-12',dueDate:'2027-01-12',accountId:'KASA-1',note:'Kurum borcu'}]);
assert.ok(created.id,'Alacak kimliği üretilmeli.');
let data=business.call('getAppData',[token,{}]);
assert.equal(data.receivables.summary.lent,3000);
assert.equal(data.receivables.summary.remaining,3000);
assert.equal(data.cash.accounts.find(x=>x.id==='KASA-1').balance,7000,'Verilen borç kasadan düşmeli.');
business.call('saveReceivableCollection',[token,{receivableId:created.id,amount:1250,date:'2026-12-20',method:'Havale / EFT',accountId:'KASA-1',note:'İlk tahsilat'}]);
data=business.call('getAppData',[token,{}]);
assert.equal(data.receivables.summary.collected,1250);
assert.equal(data.receivables.summary.remaining,1750);
assert.equal(data.receivables.items[0].status,'Kısmi');
assert.equal(data.cash.accounts.find(x=>x.id==='KASA-1').balance,8250,'Alacak tahsilatı kasaya girmeli.');
assert.ok(data.cash.movements.some(x=>x.type==='Kurum borcu verildi'));
assert.ok(data.cash.movements.some(x=>x.type==='Alacak tahsilatı'));

console.log(JSON.stringify({lent:3000,collected:1250,remaining:1750,cashBalance:8250,ok:true}));
