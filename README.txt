TAHSİLAT YÖNETİMİ

Canlı uygulama: https://eryigityusuf.github.io/tahsilat-pwa/github-pages-pwa-hazir/
Namaz Yoklama ayrı depoya taşındı: https://github.com/eryigityusuf/namaz-yoklama

Dosyalar
- Code.gs, Scripts.html, Styles.html, Index.html: uygulamanın kaynak kodu
- build-static.mjs: kaynaktan github-pages-pwa-hazir/ klasöründeki yayın dosyalarını üretir (node build-static.mjs)
- supabase/: veritabanı yapısı (schema.sql) ve sunucu fonksiyonu (node supabase/build-edge.mjs ile Code.gs'ten üretilir)
- tests/: otomatik testler (node --test tests/*.test.mjs)
- index.html (kök): iki uygulamaya yönlendiren seçim sayfası
