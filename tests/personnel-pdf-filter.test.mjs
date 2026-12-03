import assert from 'node:assert/strict';
import fs from 'node:fs';

const client=fs.readFileSync(new URL('../Scripts.html',import.meta.url),'utf8');
const server=fs.readFileSync(new URL('../Code.gs',import.meta.url),'utf8');

assert.match(client,/state\.filteredPledgeRecords=records\.slice\(\)/,'PDF için sayfadaki tüm filtrelenmiş taahhütler korunmalı.');
assert.match(client,/normalizeSearch\(x\.donationType\)==='personel'/,'Personel, güncel Referans Nevi alanından tanınmalı.');
assert.match(client,/modern\?x\.reference:\(x\.personnel\|\|''\)/,'Güncel kayıtlarda personel adı Referans alanından alınmalı.');
assert.match(client,/generatePersonnelPledgePdf',state\.token,personnel,pledgeIds/,'Rapor isteğine filtrelenmiş taahhüt kimlikleri gönderilmeli.');
assert.match(client,/window\.open\('','_blank','width=1200,height=850'\)/,'Supabase raporu tarayıcıdaki yazdırma ve PDF penceresinde açılmalı.');
assert.match(client,/summary\.activeRemaining/,'Personel raporunda aktif kalan özeti gösterilmeli.');
assert.match(server,/normalizeHeader_\(r\[2\]\) === 'PERSONEL' && normalizeKey_\(r\[6\]\) === normalizeKey_\(personnel\)/,'Sunucu Referans Nevi PERSONEL ve Referans adını eşleştirmeli.');
assert.match(server,/!hasIdFilter \|\| filteredIds\[String\(r\[0\]\)\] === true/,'Sunucu PDF kaydını mevcut filtredeki taahhütlerle sınırlamalı.');
assert.match(server,/summary:\{/,'Supabase uyumlu rapor özeti sunucuda hazırlanmalı.');
assert.doesNotMatch(server.slice(server.indexOf('function generatePersonnelPledgePdf'),server.indexOf('function generateTeacherPaymentReceiptPdf')),/DocumentApp|DriveApp/,'Personel raporu Google Drive servislerine bağlı olmamalı.');
assert.match(server,/normalizeHeader_\(r\[2\]\) === 'PERSONEL' \? r\[6\] : r\[14\]/,'Personel listesi güncel Referans alanından üretilmeli.');

console.log(JSON.stringify({modernReferenceField:true,filteredIds:true,legacyFallback:true,ok:true}));
