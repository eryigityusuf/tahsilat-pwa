import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../Scripts.html',import.meta.url),'utf8');
const dashboardStart=source.indexOf('function dashboardMonthKey');
const dashboardEnd=source.indexOf('function selectDashboardAccrualMonth');
const paymentStart=source.indexOf('function expensePaymentMonth');
const paymentEnd=source.indexOf('function staffPeriodSort',paymentStart);
assert.ok(dashboardStart>=0&&dashboardEnd>dashboardStart&&paymentStart>=0&&paymentEnd>paymentStart);
const context={normalizeSearch:value=>String(value??'').toLocaleLowerCase('tr-TR').replaceAll('ı','i').replaceAll('ş','s').replaceAll('ğ','g').replaceAll('ü','u').replaceAll('ö','o').replaceAll('ç','c')};
vm.createContext(context);
vm.runInContext(source.slice(dashboardStart,dashboardEnd)+source.slice(paymentStart,paymentEnd),context);

assert.equal(context.expensePaymentMonth('2026-09'),'2026-10','Eylül tahakkuku Ekim ödeme ayına yazılmalı.');
assert.equal(context.expensePaymentMonth('Ekim 2026'),'2026-11','Ekim tahakkuku Kasım ödeme ayına yazılmalı.');
assert.equal(context.expensePaymentMonth('Kasım 2026'),'2026-12','Kasım tahakkuku Aralık ödeme ayına yazılmalı.');
assert.equal(context.expensePaymentMonth('Aralık 2026'),'2027-01','Yıl geçişinde Aralık tahakkuku Ocak ödeme ayına yazılmalı.');
assert.match(source,/Planlanan Ödeme Ayı/,'Personel ve öğretmen tablolarında planlanan ödeme ayı görünmeli.');
assert.match(source,/Planlanan ödeme ayına göre özet · tahakkuktan bir ay sonra/,'Personel ödeme hareketleri ödeme ayına göre gruplanmalı.');

console.log(JSON.stringify({september:'2026-10',october:'2026-11',november:'2026-12',yearTransition:'2027-01',ok:true}));
