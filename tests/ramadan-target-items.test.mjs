import assert from 'node:assert/strict';
import { makeRuntime, digest } from '../supabase/functions/tahsilat-api/runtime.mjs';
import { createBusiness } from '../supabase/functions/tahsilat-api/business.mjs';

const token='ramadan-items-session';
const future=new Date(Date.now()+60_000).toISOString();
const session={userId:'USR-1',name:'Test Yönetici',email:'test@example.org',role:'YÖNETİCİ',references:[],reference:'',accessRevision:'',validatedAt:Date.now()};
const row=(width,values)=>{const r=Array(width).fill('');Object.entries(values).forEach(([i,v])=>r[Number(i)]=v);return r};
const sheets={
  'Kullanıcılar':[row(9,{0:'Kullanıcı ID'}),row(9,{0:'USR-1',1:'Test Yönetici',2:'test@example.org',3:'YÖNETİCİ',7:true})],
  'Taahhütler':[row(22,{0:'Taahhüt ID'}),row(22,{0:'TAA-1',1:2026,2:'PERSONEL',3:'Bağışçı',6:'YUSUF ERYİĞİT',7:1000,8:0,9:1000,11:'2026-12-12',15:'AKTİF',17:'RAMAZAN-I ŞERİF'})],
  'Tahsilatlar':[row(30,{0:'Tahsilat ID'}),
    row(30,{0:'HBG-IFTAR',1:'2026-12-20',3:'A',4:'İftar',5:'YUSUF ERYİĞİT',7:300,14:'ONAYLANDI',25:'PERSONEL'}),
    row(30,{0:'HBG-ZARF',1:'2026-12-21',3:'B',4:'Zarf',5:'YUSUF ERYİĞİT',7:50,14:'ONAYLANDI',25:'PERSONEL'}),
    row(30,{0:'HBG-OZEL',1:'2026-12-21',3:'C',4:'Fitre',5:'YUSUF ERYİĞİT',7:70,14:'ONAYLANDI',25:'PERSONEL'}),
    row(30,{0:'HBG-GENEL',1:'2026-12-22',3:'D',4:'RAMAZAN-I ŞERİF',5:'YUSUF ERYİĞİT',7:200,14:'ONAYLANDI',25:'PERSONEL'}),
    row(30,{0:'HBG-IHVAN',1:'2026-12-22',3:'E',4:'GENEL BAĞIŞ',5:'ALİ VELİ',7:10,14:'ONAYLANDI',25:'İHVAN'})],
  'Referans Hedefleri':[row(10,{0:'Hedef ID'}),row(10,{0:'RMZ-1',1:'2026-12-11',2:'2027-03-10',3:'YUSUF ERYİĞİT',5:800,6:true,9:'RAMAZAN'})],
  'İşlem Günlüğü':[row(6,{0:'Zaman'})]
};
const snapshot={initialized:true,revision:1,sheets,sizes:Object.fromEntries(Object.entries(sheets).map(([n,r])=>[n,r.length])),props:{TAHSILAT_DB_ID:'supabase',TAHSILAT_DATA_REVISION:'1'},cache:{[digest('session:'+token)]:{value:JSON.stringify(session),expires_at:future}}};
const runtime=makeRuntime(snapshot);
const business=createBusiness(runtime);
const range={start:'2026-12-11',end:'2027-03-10'};

// Kalem dağılımı ve ek kalem (FİTRE) kaydedilir; kalem toplamı icmali aşamaz.
assert.throws(()=>business.call('saveRamadanTargets',[token,{...range,items:[{reference:'Yusuf Eryiğit',referenceType:'PERSONEL',target:100,breakdown:{'İFTAR':200}}]}]),/aşıyor/);
const saved=business.call('saveRamadanTargets',[token,{...range,items:[
  {reference:'Yusuf Eryiğit',referenceType:'PERSONEL',target:2000,breakdown:{'İFTAR':500,'SAHUR':0,'TAAHHÜT':900,'TEBERRU':300,'ZARF':100,'KUMBARA':0,'Fitre':100}},
  {reference:'Yeni Kişi',referenceType:'İhvan',target:'',breakdown:{'İFTAR':150,'TEBERRU':50}}
]}]);
assert.equal(saved.updated,1);assert.equal(saved.created,1);
const patch=runtime.patch().rows.filter(x=>x.sheet==='Referans Hedefleri');
const yusuf=patch.find(x=>x.row_number===2).cells;
assert.equal(yusuf[5],2000);assert.equal(yusuf[11],'PERSONEL');assert.equal(JSON.parse(yusuf[10])['FİTRE'],100);
const yeni=patch.find(x=>x.cells[3]==='YENİ KİŞİ').cells;
assert.equal(yeni[5],200,'İcmal boşsa kalem toplamı icmal olur.');assert.equal(yeni[11],'İHVAN');

const report=business.call('getRamadanModule',[token,range]);
assert.deepEqual(report.itemColumns,['İFTAR','SAHUR','TAAHHÜT','TEBERRU','ZARF','KUMBARA','FİTRE']);
const y=report.rows.find(r=>r.reference==='YUSUF ERYİĞİT');
const item=n=>y.items.find(i=>i.name===n);
assert.equal(y.group,'PERSONEL');
assert.equal(item('İFTAR').actual,300);assert.equal(item('İFTAR').target,500);
assert.equal(item('ZARF').actual,50);
assert.equal(item('FİTRE').actual,70,'Ek kalem adıyla aynı alt faaliyet o kaleme sayılır.');
assert.equal(item('TAAHHÜT').actual,1000,'Yeni Ramazan taahhütleri Taahhüt kalemine sayılır.');
assert.equal(item('TEBERRU').actual,200,'Eşleşmeyen teberrular Teberru kalemine sayılır.');
assert.equal(y.target,2000);
const yk=report.rows.find(r=>r.reference==='YENİ KİŞİ');assert.equal(yk.group,'İHVAN');
const dir=Object.fromEntries(report.referenceDirectory.map(d=>[d.reference,d.groups]));
assert.deepEqual(dir['YUSUF ERYİĞİT'],['PERSONEL']);assert.deepEqual(dir['ALİ VELİ'],['İHVAN']);assert.deepEqual(dir['YENİ KİŞİ'],['İHVAN']);

// Sıfır kalem + boş icmal hedefi siler.
const runtime2=makeRuntime(snapshot);const b2=createBusiness(runtime2);
const del=b2.call('saveRamadanTargets',[token,{...range,items:[{reference:'YUSUF ERYİĞİT',target:'',breakdown:{'İFTAR':0}}]}]);
assert.equal(del.deleted,1);
// Listeden çıkarma kalıcıdır; hedef de düşer. Geri alma kaydı siler.
const runtime3=makeRuntime(snapshot);const b3=createBusiness(runtime3);
const hid=b3.call('saveRamadanTargets',[token,{...range,items:[{reference:'YUSUF ERYİĞİT',referenceType:'PERSONEL',hidden:true},{reference:'ALİ VELİ',referenceType:'İHVAN',hidden:true}]}]);
assert.equal(hid.hidden,2);
const rep3=b3.call('getRamadanModule',[token,range]);
assert.deepEqual(rep3.hiddenReferences.map(x=>x.reference+'/'+x.group).sort(),['ALİ VELİ/İHVAN','YUSUF ERYİĞİT/PERSONEL']);
assert.equal(rep3.rows.find(r=>r.reference==='YUSUF ERYİĞİT').target,0,'Çıkarılan kişinin hedefi sayılmaz.');
const back=b3.call('saveRamadanTargets',[token,{...range,items:[{reference:'ALİ VELİ',referenceType:'İHVAN',target:'',breakdown:{}}]}]);
assert.equal(back.deleted,1);
assert.deepEqual(b3.call('getRamadanModule',[token,range]).hiddenReferences.map(x=>x.reference),['YUSUF ERYİĞİT']);
// Listeler arası taşıma: hedefi olan kişi hedefiyle taşınır; hedefi olmayan kişi için liste ataması saklanır.
const runtime4=makeRuntime(snapshot);const b4=createBusiness(runtime4);
const mv=b4.call('saveRamadanTargets',[token,{...range,items:[{reference:'YUSUF ERYİĞİT',referenceType:'AHAVAT',move:true},{reference:'ALİ VELİ',referenceType:'PERSONEL',move:true}]}]);
assert.equal(mv.moved,2);
const rep4=b4.call('getRamadanModule',[token,range]);
const ga=Object.fromEntries(rep4.groupAssignments.map(x=>[x.reference,x.group]));
assert.equal(ga['YUSUF ERYİĞİT'],'AHAVAT');assert.equal(ga['ALİ VELİ'],'PERSONEL');
const y4=rep4.rows.find(r=>r.reference==='YUSUF ERYİĞİT');assert.equal(y4.target,800,'Taşınan kişinin hedefi korunur.');assert.equal(y4.group,'AHAVAT');
console.log(JSON.stringify({breakdownSaved:true,itemActuals:true,customItem:true,directory:true,hideRestore:true,moveBetweenLists:true,ok:true}));
