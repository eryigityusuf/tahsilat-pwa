import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeRuntime, digest } from '../supabase/functions/tahsilat-api/runtime.mjs';
import { createBusiness } from '../supabase/functions/tahsilat-api/business.mjs';

const token='ramadan-test-session';
const future=new Date(Date.now()+60_000).toISOString();
const session={userId:'USR-1',name:'Test Yönetici',email:'test@example.org',role:'YÖNETİCİ',references:[],reference:'',accessRevision:'',validatedAt:Date.now()};
const row=(width,values)=>{const result=Array(width).fill('');Object.entries(values).forEach(([index,value])=>result[Number(index)]=value);return result};

const sheets={
  'Kullanıcılar':[
    row(9,{0:'Kullanıcı ID'}),
    row(9,{0:'USR-1',1:'Test Yönetici',2:'test@example.org',3:'YÖNETİCİ',7:true})
  ],
  'Taahhütler':[
    row(22,{0:'Taahhüt ID'}),
    row(22,{0:'TAA-YENI',1:2026,2:'PERSONEL',3:'Yeni Bağışçı',6:'YUSUF ERYİĞİT',7:1000,8:300,9:700,11:'2026-12-12',15:'AKTİF',17:'RAMAZAN-I ŞERİF'}),
    row(22,{0:'TAA-ESKI',1:2026,2:'PERSONEL',3:'Eski Bağışçı',6:'YUSUF ERYİĞİT',7:2000,8:500,9:1500,11:'2026-12-01',15:'AKTİF',17:'RAMAZAN-I ŞERİF'}),
    row(22,{0:'TAA-DIGER',1:2026,2:'PERSONEL',3:'Başka Faaliyet',6:'YUSUF ERYİĞİT',7:900,8:100,9:800,11:'2026-12-15',15:'AKTİF',17:'KURBAN'})
  ],
  'Tahsilatlar':[
    row(30,{0:'Tahsilat ID'}),
    row(30,{0:'THS-YENI',1:'2026-12-20',2:'TAA-YENI',3:'Yeni Bağışçı',5:'YUSUF ERYİĞİT',7:300,14:'ONAYLANDI'}),
    row(30,{0:'THS-ESKI',1:'2026-12-20',2:'TAA-ESKI',3:'Eski Bağışçı',5:'YUSUF ERYİĞİT',7:500,14:'ONAYLANDI'}),
    row(30,{0:'THS-DIGER',1:'2026-12-20',2:'TAA-DIGER',3:'Başka Faaliyet',5:'YUSUF ERYİĞİT',7:100,14:'ONAYLANDI'}),
    row(30,{0:'HBG-1',1:'2026-12-22',2:'',3:'Doğrudan Teberru',5:'YUSUF ERYİĞİT',7:200,14:'ONAYLANDI',25:'PERSONEL'}),
    row(30,{0:'HBG-BEKLEYEN',1:'2026-12-22',2:'',3:'Bekleyen Teberru',5:'YUSUF ERYİĞİT',7:80,14:'BEKLİYOR',25:'PERSONEL'})
  ],
  'Referans Hedefleri':[
    row(10,{0:'Hedef ID'}),
    row(10,{0:'RMZ-1',1:'2026-12-11',2:'2027-03-10',3:'YUSUF ERYİĞİT',5:800,6:true,9:'RAMAZAN'}),
    row(10,{0:'NORMAL-1',1:'2026-12-01',2:'2026-12-31',3:'YUSUF ERYİĞİT',5:9000,6:true,9:'TAHSİLAT'})
  ],
  'İşlem Günlüğü':[row(6,{0:'Zaman'})]
};
const snapshot={initialized:true,revision:1,sheets,sizes:Object.fromEntries(Object.entries(sheets).map(([name,rows])=>[name,rows.length])),props:{TAHSILAT_DB_ID:'supabase',TAHSILAT_DATA_REVISION:'1'},cache:{[digest('session:'+token)]:{value:JSON.stringify(session),expires_at:future}}};
const runtime=makeRuntime(snapshot);
const business=createBusiness(runtime);
const report=business.call('getRamadanModule',[token,{start:'2026-12-11',end:'2027-03-10'}]);

assert.equal(report.rows.length,1);
assert.equal(report.summary.newPledge,1000,'Yalnızca dönem içindeki Ramazan taahhüdü sayılmalı.');
assert.equal(report.summary.pledgeCollections,300,'Eski veya başka faaliyetli taahhüt tahsilatı sayılmamalı.');
assert.equal(report.summary.donations,200,'Yalnızca onaylı doğrudan teberru sayılmalı.');
assert.equal(report.summary.totalIncome,500);
assert.equal(report.summary.target,800);
assert.equal(report.summary.remaining,300);
assert.equal(report.rows[0].referenceType,'PERSONEL');
assert.ok(['Bekliyor','Devam ediyor','Hedef tamamlanmadı'].includes(report.rows[0].status),'Döneme göre geçerli bir hedef durumu üretilmeli.');

const saved=business.call('saveRamadanTargets',[token,{start:'2026-12-11',end:'2027-03-10',items:[{reference:'Yusuf Eryiğit',target:900}]}]);
assert.equal(saved.updated,1,'Aynı kişinin farklı harf biçimi mevcut hedefi güncellemeli.');
const targetPatch=runtime.patch().rows.find(x=>x.sheet==='Referans Hedefleri'&&x.row_number===2)?.cells;
assert.equal(targetPatch?.[5],900);

const source=readFileSync(new URL('../Code.gs',import.meta.url),'utf8');
assert.match(source,/referenceTargetType_\(r\[9\]\)!=='RAMAZAN'/,'Ramazan hedefi genel hedef ekranından ayrılmalı.');

console.log(JSON.stringify({newPledge:report.summary.newPledge,linkedCollection:report.summary.pledgeCollections,directDonation:report.summary.donations,oldPledgeExcluded:true,ramadanTargetsSeparated:true,targetUpdate:true,ok:true}));
