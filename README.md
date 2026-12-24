# EARLAB

Tarayıcıda çalışan, Türkçe arayüzlü bir kulak antrenmanı uygulaması. EQ, kompresyon, reverb, delay, ses seviyesi ve stereo algısı üzerine dinleme egzersizleri içerir.

[GitHub deposu](https://github.com/latifyorum/earlab) · [Geliştirici: latifyorum](https://github.com/latifyorum)

## Özellikler

- Orijinal ve işlenmiş ses arasında A/B karşılaştırması.
- Frekans, filtre, rezonans ve EQ ayarı eşleştirme egzersizleri.
- Kompresör, reverb, delay ve distortion parametrelerini tanıma.
- Pan, stereo genişlik, konum ve stem dengesi çalışmaları.
- Üç zorluk seviyesi, süreli EQ egzersizi, puanlama ve hata analizi.
- Kendi ses dosyalarınla çalışma; dosya seçilmediğinde uygun egzersizlerde pink noise kullanımı.
- Kör tahmin tabanına göre düzeltilmiş tur puanı ve zorluğa göre ağırlıklı toplam puan.
- Modül ve zorluk bazında son 500 turun tarayıcıda saklanması, son 10 turun ve puan değişiminin gösterilmesi.
- Tamamlanmış turlara göre otomatik zorluk seçimi; elle seviye seçme seçeneği.
- Tek HTML dosyası olarak derleme.

## Kurulum

Node.js 22 LTS ve npm gereklidir.

```sh
git clone https://github.com/latifyorum/earlab.git
cd earlab
npm ci
npm run dev
```

Terminalde gösterilen yerel adresi tarayıcıda aç.

## Kullanım

1. Bir egzersiz ve zorluk seviyesi seç.
2. İstersen tarayıcının desteklediği bir ses dosyası yükle. Kit Cut için bir davul kaydı, Balance Memory için 2–6 hizalı stem gerekir. Yüklenen dosyaların en fazla ilk 30 saniyesi kullanılır.
3. Turu başlat; yanıtlamadan önce B’yi en az 0,8 saniye dinle. Eşleştirme ayarlarını değiştirince yeni B’yi tekrar dinle. Bu kontrol sesin seçili kalma süresini ölçer; fiziksel olarak dinlendiğini doğrulayamaz.
4. Yanıtını değerlendir ve tur sonunda sonuçlarını incele.

Ses dosyaları tarayıcı içinde işlenir; uygulamada dosya yükleyen bir sunucu veya hesap sistemi yoktur. Toplam puan ve geçmiş kullanılan tarayıcıya ve site adresine bağlıdır; site verilerini temizlemek bunları sıfırlar. Önceki sürümün toplam puanı korunur; eski turların ayrıntıları bulunmadığı için geçmişe dönüştürülmez.

## Puan ve gelişim

Tur puanı `max(0, (ham ortalama − kör tahmin) / (100 − kör tahmin) × 100)` ile hesaplanır. Düzeltme yanıt başına değil, tur ortalamasına uygulanır. Her sorunun geri bildiriminde ham puan, tur sonucunda düzeltilmiş puan ve kullanılan taban gösterilir. Tabanlar, değiştirilmeyen başlangıç ayarlarının 40.000 soruluk sessiz simülasyonundan gelir; seçenekli sorularda eşit olasılıklı tahmin kullanılır. Balance Memory tabanı stem sayısına da bağlıdır. Tabanlar yaklaşık değerlerdir; kısa turlarda şans etkisi tamamen yok olmaz.

Sprint puanı ayrıca `min(yanıt sayısı / 10, 1)` ile çarpılır: tek kusursuz yanıt en fazla 10/100 getirir. Süre yalnız yanıt beklenirken işler. Toplam puana tur sonunda `tur puanı × yanıt sayısı × zorluk katsayısı` eklenir; katsayılar kolayda 1, ortada 1,5, zorda 2’dir. Turu erken bitir düğmesi de puanı ve geçmişi kaydeder; sekmeyi kapatmak sürmekte olan turu kaydetmez.

Otomatik zorluk her modül için ayrı çalışır. Aynı seviyede tamamlanmış son üç turun ortalaması en az 75 ise bir seviye yükselir, 30’un altındaysa bir seviye düşer. Erken biten turlar bu karara katılmaz. Zorluk sürgüsünü elle değiştirmek otomatik seçimi kapatır.

## Testler

```sh
npm test
npm run build
npm run calibrate
```

`npm test` puanlama, dinleme kilidi, kalıcı kayıtlar, hedef aralıkları ve otomatik zorluğu sınar. `calibrate`, soru üretimi değiştiğinde sürümlenen `src/blindBaselines.ts` tablosunu aynı rastgelelik tohumu ile yeniden üretir; ses oluşturmaz.

22 modülün tarayıcı akış testi için Playwright ve Microsoft Edge gerekir. Playwright kuruluysa `npm run test:ui` çalıştır; mevcut başka bir kurulum için `PLAYWRIGHT_MODULE_PATH` ortam değişkenini paket dizinine ayarla. Farklı bir tarayıcı kanalı `BROWSER_CHANNEL` ile seçilebilir. Testler sesi susturur; yükleme akışlarında sahte decode kullanır ve işitsel doğrulama yapmaz.

## Derleme

```sh
npm run build
```

Bu komut önce TypeScript kontrolünü çalıştırır, ardından uygulamayı `dist/index.html` içine paketler. Bu dosyayı tarayıcıda açabilir veya statik bir sunucuda yayımlayabilirsin. Sesin başlatılması tarayıcıda kullanıcı etkileşimi gerektirir.

## Proje yapısı

```text
src/
  audio.ts       Ses motoru
  audio/         Ses işleme ve efektler
  exercises/     Egzersiz tanımları ve soru üretimi
  ui/            Arayüz bileşenleri
  main.ts        Uygulama akışı
  points.ts      Kalıcı toplam puan
  progress.ts    Tur geçmişi ve uyarlanan zorluk
  listening.ts   B dinleme süresi kontrolü
  blindBaselines.ts Kör tahmin kalibrasyonu
  statistics.ts  Puanlama ve hata analizi
  style.css      Görünüm
index.html       Uygulama iskeleti
vite.config.ts   Tek HTML dosyası derleme ayarı
```

`tests/` regresyon testlerini, `scripts/` kalibrasyon betiğini içerir ve Git ile sürümlenir. `node_modules/`, `dist/` ve eski yerel araçları içeren `work/` Git dışında tutulur. Yeni `before-*.html` kopyaları yerine Git geçmişini kullan. Tekrarlanabilir bağımlılık kurulumu için `package-lock.json` depoda tutulur. Geçmişi taşıyan bir dağıtım için depoyu klonla; kaynak ZIP arşivleri `.git` içermez.

## Katkı ve hata bildirimi

Hata veya önerilerin için [issue açabilirsin](https://github.com/latifyorum/earlab/issues). Hata bildiriminde tarayıcı sürümünü, egzersizi ve sorunu yeniden oluşturma adımlarını belirt. Değişiklik göndermeden önce `npm run build` komutunun başarılı olduğunu kontrol et.

## Lisans

[MIT](LICENSE) — Copyright (c) 2026 latifyorum.
