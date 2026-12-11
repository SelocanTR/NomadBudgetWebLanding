# Nomad Budget — tanıtım sitesi

**[nomadbudgetapp.com](https://nomadbudgetapp.com/)** · [Türkçe (`/tr/`)](https://nomadbudgetapp.com/tr/) · [Blog (`/blog/`)](https://nomadbudgetapp.com/blog/) · [TR Blog (`/tr/blog/`)](https://nomadbudgetapp.com/tr/blog/) · [Comparisons (`/alternatives/`)](https://nomadbudgetapp.com/alternatives/) · [Legal (`/legal/`)](https://nomadbudgetapp.com/legal/) · Astro (statik) · GitHub Pages

## Komutlar

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # dist/
npx astro check      # tip denetimi
```

## Blog

Yazılar `src/content/blog/<dil>/<slug>/index.md`; adresler `/blog/<slug>/` ve `/tr/blog/<slug>/`.
Yazım kuralları, yazar bilgisi ve frontmatter: **`docs/blog-yazim-rehberi.md`**.

- `draft: true` yazılar ve `pubDate`'i gelmemiş yazılar yalnız `npm run dev`'de görünür; build'e
  girmez. Deploy workflow'u her sabah 08:00'de (TR) yeniden çalışır, o günün yazısı push olmadan
  yayına girer. Plan: `docs/blog-yazim-rehberi.md` §2.
- Yayındaki her yazının öbür dilde eşi (aynı `translationKey`) olmalı, yoksa build durur.
- Menüdeki Blog linki, sitemap ve `llms.txt`'deki liste ilk yayındaki yazıyla kendiliğinden gelir;
  o zamana kadar `/blog/` boş ve `noindex`.
- RSS: `/blog/rss.xml`, `/tr/blog/rss.xml`.

## Uygulama deposundan gelen dosyalar

Site, uygulama deposunun (`../NomadBudget`) küre dokusunu, taşıt sprite'larını, bayrakları,
`Store/screenshots` altındaki ham iPhone ekran görüntülerini (kırpılmadan, oranı korunarak),
ve illüstrasyonları kullanır. Bunlar üretilip **commit'lenir**;
GitHub Actions yalnız bu depoyu görür.

```bash
node scripts/build-assets.mjs   # public/globe, transport, shots, art, icons + src/data/geo.json, flags.json
node scripts/build-og.mjs       # public/og-en.jpg, og-tr.jpg (1200×630 paylaşım kartları)
```

Uygulamada küre, sprite ya da mağaza görselleri değişince ikisi yeniden çalıştırılır.

```bash
node scripts/build-cost.mjs     # src/data/cost.json + public/countries/*.webp, public/flags/*.svg
```

"Bütçen nerede daha uzun yeter?" bölümünün (`CostSection.astro`, hesap `src/cost/compare.ts`)
verisi: uygulamanın `price-levels.json`'undan 178 ülke. Komşu ülkeden türetilen (tier E / proxy)
ülkeler ve kira bilinçli olarak dışarıda. Uygulamada fiyat verisi ya da kapaklar değişince
yeniden çalıştırılır (`--force` kapakları da yeniden üretir).

## Yasal sayfalar

`/legal/` ve `/tr/legal/` altında: kullanım koşulları, gizlilik, KVKK, sorumluluk reddi,
lisanslar ve hesap silme. Metinler uygulamanın `src/legal` verisinden (ve
`legal/delete-account.html`'den) `src/data/legal.json`'a üretilip commit'lenir:

```bash
node scripts/build-legal.mjs    # uygulamada export-legal.mjs her çalıştığında
```

Eski kopyalar `legal.rubeeks.co/nomadbudget/` (PortyLegal deposu) mağaza linkleri için
yayında kalır; canonical'ları buraya bakar. Davet linkleri (`join`, `.well-known`) orada kalır.
`APP=/başka/yol node scripts/build-assets.mjs` ile farklı bir uygulama klasörü verilebilir.

## Hero küresi

`src/globe/` — WebGL, kütüphanesiz (~8 KB gzip).

| Dosya | Görev |
|---|---|
| `renderer.ts` | Uygulamanın Skia shader'ının (Globe.tsx) GLSL karşılığı + yolculuk ülkelerinin dolgusu |
| `routes.ts` | Rota çizgileri (uygulamanın çizgi dili), taşıt, rozetler — Canvas 2D |
| `stars.ts` | Uygulamanın yıldız hash'i, boyut başına bir kez |
| `geo.ts` | Uygulamanın `src/lib/globe.ts` matematiği |
| `hero.ts` | Zaman çizelgesi, kamera, sürükleme, chip'ler, toplam kartı |

Örnek yolculuk `src/data/journey.ts` (tutarlar temsilî; sayfada "Örnek yolculuk" yazar).
Ülke sırası `src/data/journey-codes.mjs` — değişirse `build-assets.mjs` yeniden çalıştırılmalı
(`ids.png` bu sıraya göre boyanır).

`?globe-t=12000` küreyi o milisaniyede dondurur (ekran görüntüsü için). Donmuş modda
`document.querySelector('.hero').dataset.schedule` tüm zamanlamaları verir.

Hareket azaltma açıksa tek bir durağan kare, WebGL yoksa illüstrasyon gösterilir; sekme
gizliyken ya da hero ekran dışındayken döngü durur.

## Yayın (bir kerelik kurulum)

1. **GitHub → Settings → Pages → Source: GitHub Actions.** `main`'e her push
   `.github/workflows/deploy.yml` ile yayınlanır.
2. **Settings → Pages → Custom domain:** `nomadbudgetapp.com` (`public/CNAME` zaten var).
3. **Cloudflare DNS:** `CNAME nomadbudget → selocantr.github.io`. `legal` kaydıyla aynı düzen
   (proxy'li, TLS'i Cloudflare sonlandırır).
4. **Cloudflare → Security → Bots / AI Crawl Control:** yapay zeka tarayıcılarını engelleyen
   ayar bu alan için **kapalı** olmalı; yoksa `robots.txt`'deki izinler işe yaramaz.
5. **Google Search Console + Bing Webmaster Tools:** alanı DNS TXT ile doğrula,
   `https://nomadbudgetapp.com/sitemap.xml` gönder. Bing'de IndexNow'u aç.

## Açık işler

- Ödeme yakalama özelliğinin (v1.0.4) gerçek ekran görüntüsü yok; `scripts/capture-shot.mjs`
  panonun görüntüsüne "Waiting for your OK" bölümünü ekleyerek bir tane üretiyor (build-assets
  onu çağırır). Gerçeği `Store/Screenshots/`'a konup `scripts/build-assets.mjs` →
  `SHOTS.capture`'a dosya adı yazılır, betik yeniden çalıştırılır.
- Rota filminin (v1.2.0) de gerçek görüntüsü yok; `scripts/film-shot.mjs` filmin çizim
  ölçüleriyle bir kare üretiyor (Türkiye'ye varış: hero'nun küresi yakın çekim, polaroid yığını,
  ülke hapı, tutar). Küre `.work/film-globe.png`'de saklanır; yoksa dev sunucusu açıkken
  `globe-still.mjs` ile çekilir. Gerçek ekran görüntüsü gelince `SHOTS.film`'e yazılır. Daha
  iyisi, özellik bölümüne gerçek bir film MP4'ü koymak.
- App Store rozeti şu an metin butonu. Apple'ın resmî "Download on the App Store" rozeti
  (Apple Marketing Tools) indirilip `DownloadIcon`/buton yerine konabilir.
- Android yayınlanınca: `i18n.ts` → `hero.android` metni ve FAQ, Play butonu.
- `legal/join.html` içindeki `STORE` sabiti (uygulama deposu) hâlâ boş.
- Yaşam maliyeti panelindeki App Store linkleri `ct=cost-<ev>-<hedef>` taşıyor, ama App Store
  Connect kampanyayı ancak `pt=` (sağlayıcı jetonu, App Analytics → Campaigns) ile sayar.
  Jeton alınınca `CostSection.astro`'daki store linkine eklenmeli. Play tarafı `referrer` UTM ile hazır.
