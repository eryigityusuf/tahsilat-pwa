import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const client = readFileSync(new URL('../Scripts.html', import.meta.url), 'utf8');
const server = readFileSync(new URL('../Code.gs', import.meta.url), 'utf8');

assert.match(client, /openDashboardAnalysisDetail\('reference'/, 'Referans Nevi kalemleri tıklanabilir olmalı.');
assert.match(client, /analysisBars\(activities,'activity'\)/, 'Faaliyet kalemleri detay penceresini açmalı.');
assert.match(client, /analysisBars\(subActivities,'subactivity'\)/, 'Alt faaliyet kalemleri detay penceresini açmalı.');
assert.match(client, /openDashboardAnalysisMatrix\('activity'\)/, 'Faaliyet için tek bir toplu aylık detay listesi bulunmalı.');
assert.match(client, /openDashboardAnalysisMatrix\('subactivity'\)/, 'Alt faaliyet için tek bir toplu aylık detay listesi bulunmalı.');
assert.match(client, /Satırlar.*faaliyet.*sütunlar.*ayları/, 'Toplu detay matrisi faaliyetleri satırlarda ve ayları sütunlarda göstermeli.');
assert.doesNotMatch(client, /dashboard-bar-row analysis-detail-trigger/, 'Faaliyet kalemlerinde ayrı ayrı detay düğmesi bulunmamalı.');
assert.match(client, /Toplam taahhüt/, 'Faaliyet ayrıntısında toplam taahhüt gösterilmeli.');
assert.match(client, /Dönem tahsilatı/, 'Faaliyet ayrıntısında dönem tahsilatı gösterilmeli.');
assert.match(client, /Tahsilat yüzdesi/, 'Faaliyet ayrıntısında tahsilat yüzdesi gösterilmeli.');
assert.match(client, /Kalan tahsilat/, 'Faaliyet ayrıntısında kalan tahsilat gösterilmeli.');
assert.match(client, /Ay ay tahsilat toplamları/, 'Faaliyet ve alt faaliyet ayrıntısında aylık tahsilat icmali bulunmalı.');
assert.match(client, /dashboardPledgeDimensionValue/, 'Taahhüt toplamları faaliyet ve alt faaliyet adına göre hesaplanmalı.');
assert.match(client, /Teberruyu.*düzelt/, 'Doğrudan teberru detayında düzeltme düğmesi bulunmalı.');
assert.match(client, /Taahhüdü düzelt/, 'Bağlı tahsilatta taahhüt düzeltme düğmesi bulunmalı.');
assert.match(client, /inputField\('Faaliyet','fActivity'.*GENEL TEBERRU.*readonly/, 'Teberru faaliyeti Genel Teberru olarak sabit olmalı.');
assert.match(client, /selectField\('Alt Faaliyet','fType',donationSubActivityOptions\('GENEL BAĞIŞ'\)\)/, 'Alt faaliyet mevcut türlerin birleştirilmiş listesinden seçilmeli; yeni teberruda GENEL BAĞIŞ hazır seçili gelmeli.');
assert.match(client, /canonicalDonationSubActivity/, 'Genel Teberru alt faaliyet adı Genel Bağış olarak birleştirilmeli.');
assert.match(server, /collectionIds:\[\]/, 'Sunucu analiz kalemlerine hareket kimliklerini eklemeli.');
assert.match(server, /return 'GENEL TEBERRU'/, 'Eski doğrudan teberrular ana faaliyette Genel Teberru olmalı.');
assert.match(server, /return 'GENEL BAĞIŞ'/, 'Alt faaliyet analizinde Genel Bağış adı kullanılmalı.');

console.log(JSON.stringify({clickableAnalysis:true,editableDetails:true,generalDonationActivity:true,ok:true}));
