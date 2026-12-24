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
- Toplam puanın tarayıcının `localStorage` alanında saklanması.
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
2. İstersen tarayıcının desteklediği bir ses dosyası yükle. Balance Memory için 2–6 hizalı stem gerekir. Yüklenen dosyaların en fazla ilk 30 saniyesi kullanılır.
3. Turu başlat; egzersizin sunduğu dinleme ve yanıt kontrollerini kullan.
4. Yanıtını değerlendir ve tur sonunda sonuçlarını incele.

Ses dosyaları tarayıcı içinde işlenir; uygulamada dosya yükleyen bir sunucu veya hesap sistemi yoktur. Toplam puan kullanılan tarayıcıya ve site adresine bağlıdır; site verilerini temizlemek puanı sıfırlar.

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
  statistics.ts  Puanlama ve hata analizi
  style.css      Görünüm
index.html       Uygulama iskeleti
vite.config.ts   Tek HTML dosyası derleme ayarı
```

`node_modules/`, `dist/` ve yerel yedekler, kontrol betikleri ile npm araçlarını içeren `work/` Git dışında tutulur. Tekrarlanabilir bağımlılık kurulumu için `package-lock.json` depoda tutulur.

## Katkı ve hata bildirimi

Hata veya önerilerin için [issue açabilirsin](https://github.com/latifyorum/earlab/issues). Hata bildiriminde tarayıcı sürümünü, egzersizi ve sorunu yeniden oluşturma adımlarını belirt. Değişiklik göndermeden önce `npm run build` komutunun başarılı olduğunu kontrol et.

## Lisans

[MIT](LICENSE) — Copyright (c) 2026 latifyorum.
