import assert from 'node:assert/strict';
import fs from 'node:fs';

const styles=fs.readFileSync(new URL('../Styles.html',import.meta.url),'utf8');
assert.match(styles,/\.data-table-analysis-matrix tbody th:first-child\{[^}]*background:#f1f7f8[^}]*color:#12334d/,'Faaliyet ve alt faaliyet adları açık zeminde koyu yazıyla görünmeli.');
assert.match(styles,/\.data-table-analysis-matrix tbody tr:nth-child\(even\) th:first-child\{background:#e9f3f5\}/,'Sabit ilk sütun zebra satırlarla ayrılmalı.');
assert.match(styles,/\.data-table-analysis-matrix tbody tr:hover th:first-child\{background:#dcecef;color:#0b2941\}/,'Satır üzerine gelindiğinde ilk sütun da belirginleşmeli.');
assert.match(styles,/\.data-table-analysis-matrix \.analysis-matrix-total th:first-child\{[^}]*color:#0b2941/,'Genel toplam etiketi de yüksek kontrastlı olmalı.');

console.log(JSON.stringify({rowLabelsVisible:true,zebraContrast:true,hoverContrast:true,totalContrast:true,ok:true}));
