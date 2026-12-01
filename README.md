<div align="center">

<img src="docs/01-kapak.png" alt="KAYSERİ TEKNİK SERVİS VERİTABANI — Enes Öztürk elmas imzalı kapak" width="100%">

# KAYSERİ TEKNİK SERVİS VERİTABANI

**OpenOffice Base mimarisiyle tasarlanmış 3NF servis veri modeli: ER şema, SQL laboratuvarı, form simülatörü ve yönetim raporları tek çalışma alanında.**

[![Doğrulama](https://img.shields.io/badge/Do%C4%9Frulama-lint%20%2B%20build%20ge%C3%A7ti-2EA043?style=for-the-badge)](https://github.com/EnesBinMalik/kayseri-teknik-servis-veritabani)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&style=for-the-badge)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6-3178C6?logo=typescript&logoColor=white&style=for-the-badge)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&style=for-the-badge)](https://vite.dev/)

[![Elmas İmzalı](https://img.shields.io/badge/Elmas%20%C4%B0mzal%C4%B1-Enes%20%C3%96zt%C3%BCrk-D4AF37?style=for-the-badge&logo=diamond&logoColor=white)](https://github.com/EnesBinMalik)
[![Premium](https://img.shields.io/badge/Premium-Elmas%20Seri-F43F5E?style=for-the-badge)](https://github.com/EnesBinMalik/kayseri-teknik-servis-veritabani)
[![Durum](https://img.shields.io/badge/Durum-Tamamland%C4%B1-2EA043?style=for-the-badge)](https://github.com/EnesBinMalik/kayseri-teknik-servis-veritabani)
[![Lisans](https://img.shields.io/badge/Lisans-T%C3%BCm%20Haklar%20Sakl%C4%B1%C4%9F%C4%B1-6E7681?style=for-the-badge)](https://github.com/EnesBinMalik/kayseri-teknik-servis-veritabani)

<img src="docs/rozet-enes-ozturk.png" alt="Enes Öztürk beş kare yörüngeli elmas tamamlama rozeti" width="100%">

</div>

---

## Hakkında

**Kayseri Teknik Servis Veritabanı**, Kayseri sanayi ekosistemindeki bir teknik servis ve otomasyon atölyesi için tasarlanmış, 3NF düzeyinde ilişkisel bir veri modelinin interaktif sunumudur. Proje; beş tablo, kırk bir alan, on dört kısıtlama ve dört adet 1:N ilişki üzerinden müşteri, cihaz, teknisyen, parça ve bakım kaydı akışını modeller.

Uygulama, bir `.odb` dosyası üretmek yerine bu mimariyi tarayıcıda yeniden canlandırır: ER diyagramı, alan sözlüğü, HSQLDB DDL metinleri, servis kabul formu, altı kayıtlı SQL sorgusu, üç yazdırılabilir yönetim raporu ve doğal dil sorgulama arayüzü aynı kabukta toplanır. Veriler `localStorage` anahtarında tutulur; tüm sorgu sonuçları bellek içindeki örnek kayıtlar üzerinde çalışan TypeScript değerlendiricilerinden gelir.

> Bu uygulamanın tasarımı, mimarisi ve elmas mührü **Enes Öztürk**'e aittir.

---

## Öne çıkan yetenekler

| Yetenek | Teknik karşılık |
| --- | --- |
| **3NF veri modeli** | 5 tablo, 41 alan, 14 CHECK/UNIQUE kısıtlaması, 4 ilişki. |
| **ER diyagramı** | Beş varlık kartı, PK/FK/UQ rozetleri, kardinalite bağlantıları. |
| **Alan sözlüğü** | OpenOffice Base tipi, uzunluk/format, zorunluluk ve doğrulama kuralı. |
| **DDL üretimi** | CREATE TABLE metinleri, IDENTITY, FK ve ALTER TABLE RESTART WITH. |
| **Form simülatörü** | Servis kabul formu, müşteri–cihaz alt formu ve parça stok girişi. |
| **Canlı tablolar** | 12 bakım kaydı, 8 cihaz, 6 müşteri, 6 parça, 4 teknisyen. |
| **SQL laboratuvarı** | Aylık maliyet, garanti, kronik arıza, performans, stok ve bölge sorguları. |
| **CSV dışa aktarım** | Sorgu sonuç tablosundan noktalı virgül ayıraçlı CSV indirme. |
| **Yönetim raporları** | R_01 aylık maliyet, R_02 cihaz karnesi, R_03 stok ve teknisyen. |
| **SQL yedek betiği** | Tüm DDL, INSERT ve sorguları içeren tek `.sql` dosyası. |
| **Yazdırma düzeni** | Kenar çubuğunu gizleyen A4 odaklı `@media print` düzeni. |
| **EÖ elmas mührü** | Beş farklı gerçek kare ve projeye özel elmas tamamlama rozeti. |

---

## Veri ve sayfa modeli

| Varlık / sayfa | Öğe | Anahtar / aralık | Açıklama |
| --- | --- | --- | --- |
| ``Musteriler`` | 8 | `Musteri_ID` PK · `Telefon` UQ | 3 |
| ``Cihazlar`` | 8 | `Cihaz_ID` PK · `Musteri_ID` FK · `Seri_No` UQ | 2 |
| ``Teknisyenler`` | 6 | `Teknisyen_ID` PK · `Telefon` UQ | 2 |
| ``Parcalar`` | 8 | `Parca_ID` PK · `Parca_Kodu` UQ | 3 |
| ``Bakim_Kayitlari`` | 11 | `Bakim_ID` PK · 3 FK | 4 |

---

## Hesaplama ve uygulama katmanı

| Katman | Uygulama |
| --- | --- |
| **Durum yönetimi** | `App.tsx` yedi bölümü tek bir `activeSection` durumunda yönetir; form ve sekme durumları bileşen yereldir. |
| **Doğrulama katmanı** | Ekleme işlemlerinde UNIQUE/CHECK hataları Türkçe iletilerle taklit edilir. |
| **Sorgu değerlendirme** | HSQLDB metni belgedir; `evaluate(db)` fonksiyonları sonuç satırlarını üretir. |
| **Tutar biçimi** | `Intl.NumberFormat('tr-TR', {currency:'TRY'})` ile ₺19.345,00 biçimi. |
| **Kalıcılık** | Yalnızca `kayseri_teknik_servis_db_v1` anahtarlı `localStorage`. |
| **Sunucu** | `server.ts` Express ile geliştirmede Vite middleware, üretimde `dist/` sunar. |
| **AI uç noktaları** | `/api/ai/query` ve `/api/ai/diagnose`; anahtar yoksa arayüz hata şeridi gösterir. |

---

## Görsel seti — beş ayrı gerçek arayüz karesi

Aşağıdaki kapaklar, çalışan uygulamanın farklı ekran durumlarından alınmış **beş ayrı gerçek kareyi** gösterir. Her kare farklı bir görsel kompozisyonla işlenmiştir; aynı kare iki kapakta tekrar kullanılmaz.

### 1. Mimari ve kurulum özeti

`docs/01-kapak.png` — KPI şeridi, tasarımcı profili ve altı aşamalı `.odb` kurulum planı.

<img src="docs/01-kapak.png" alt="KAYSERİ TEKNİK SERVİS VERİTABANI — Mimari ve kurulum özeti, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

### 2. ER diyagramı ve alan sözlüğü

`docs/02-kapak.png` — Beş varlık kartı, kardinalite katmanı, `Bakim_Kayitlari` alan tablosu ve DDL bloğu.

<img src="docs/02-kapak.png" alt="KAYSERİ TEKNİK SERVİS VERİTABANI — ER diyagramı ve alan sözlüğü, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

### 3. Servis kabul ve canlı veri

`docs/03-kapak.png` — Form sekmeleri, üç list kutusu, hesaplanan tutar ve 12 satırlık canlı tablo.

<img src="docs/03-kapak.png" alt="KAYSERİ TEKNİK SERVİS VERİTABANI — Servis kabul ve canlı veri, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

### 4. SQL sorgu laboratuvarı

`docs/04-kapak.png` — Altı sorgu kartı, koyu SQL bloğu ve dört satırlık canlı sonuç tablosu.

<img src="docs/04-kapak.png" alt="KAYSERİ TEKNİK SERVİS VERİTABANI — SQL sorgu laboratuvarı, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

### 5. Yönetim raporları

`docs/05-kapak.png` — R_01 aylık maliyet raporunun yazdırılabilir A4 görünümü.

<img src="docs/05-kapak.png" alt="KAYSERİ TEKNİK SERVİS VERİTABANI — Yönetim raporları, Enes Öztürk elmas imzalı gerçek arayüz karesi" width="100%">

---

## Kurulum

**Gereksinimler:** Node.js 20+ ve modern bir tarayıcı.

```bash
git clone https://github.com/EnesBinMalik/kayseri-teknik-servis-veritabani.git
cd kayseri-teknik-servis-veritabani
npm install
npm run dev
```

`npm run dev` komutu `tsx server.ts` ile Express sunucusunu başlatır ve varsayılan olarak `http://localhost:3000` adresini kullanır. Yapay zekâ bölümlerinin çalışması için sunucu ortamında `GEMINI_API_KEY` tanımlanmalıdır; anahtar olmadan diğer altı bölüm normal çalışır, AI ekranları yalnızca uyarı gösterir. `.env.example` isteğe bağlı bir şablondur, depoda gerçek anahtar yoktur.

Diğer komutlar:

```bash
npm run lint      # TypeScript tip kontrolü (tsc --noEmit)
npm run build     # Üretim derlemesi (dist/)
npm run preview   # Derlemeyi yerelde önizle
```

---

## Teknik mimari

```text
Enes Öztürk / Kayseri Teknik Servis
        │
        ▼
[ React 19 + TypeScript + Vite 8 ] ─► App.tsx ─► 7 bölüm
        │
        ├──► databaseSchema ─► 5 tablo · 41 alan · 14 kısıtlama · 4 ilişki
        ├──► seedData ───────► 36 kayıt ─► localStorage
        ├──► queriesAndDocs ► 6 sorgu ─► evaluate(db) ─► sonuç tablosu
        ├──► exportUtils ────► .sql yedek betiği + CSV
        └──► server.ts ──────► Express ─► /api/ai/query · /api/ai/diagnose
```

### Kaynak dosya haritası

```text
src/App.tsx                     Yedi bölümün durum merkezi, doğrulama ve kalıcılık
src/components/Sidebar.tsx      Yedi maddelik ana gezinme ve marka alanı
src/components/OverviewSection.tsx       KPI şeridi ve kurulum yol haritası
src/components/SchemaSection.tsx         ER diyagramı, alan sözlüğü ve DDL
src/components/FormsAndDataSection.tsx   Formlar ve canlı tablolar
src/components/SqlLabSection.tsx         Sorgu kartları ve sonuç tablosu
src/components/ReportsSection.tsx        Üç yazdırılabilir rapor
src/components/AiQuerySection.tsx       Doğal dil sorgulama arayüzü
src/components/AiDiagramsSection.tsx     İş akışı, maliyet ve parça ağı diyagramları
src/data/databaseSchema.ts      Tablo şemaları, kısıtlar ve DDL üretimi
src/data/queriesAndDocs.ts      Altı sorgu, form planları ve LinkedIn kiti
src/data/seedData.ts            36 örnek kayıt
src/utils/exportUtils.ts        SQL betiği ve CSV üretimi
server.ts                       Express sunucusu ve AI uç noktaları
```

---

## Dürüstlük notları

Aşağıdaki sınırlar bilinçli olarak belirtilmiştir; proje tanıtımında abartılı iddia kullanılmaz:

1. Depoda gerçek bir `.odb` dosyası veya HSQLDB sunucusu yoktur; beş tablo TypeScript nesneleridir.
2. "Canlı Çalıştırıldı (n satır)" ifadesi SQL yürütme anlamına gelmez; sonuçlar bellek içi `evaluate(db)` çağrılarından gelir.
3. CHECK/UNIQUE doğrulaması tarayıcı tarafında taklit edilir; bir veritabanı kısıtlama motoru çalışmaz.
4. AI sorgu ve teşhis tabloları model çıktısıdır; üretilen SQL yeniden çalıştırılmaz ve doğrulanmaz.
5. "Kayseri geneli 6 bölge" etiketi sabittir; örnek verilerde 5 ilçe mevcuttur, altıncısı yalnızca seçeneklerdedir.
6. Rapor tarihi `01.12.2026` sabit bir demo değeridir; "Yazdır / PDF" tarayıcı yazdırma penceresini açar.

---

## Doğrulama

`npm run lint` ve `npm run build` bu depoda başarıyla çalıştırıldı: **Doğrulama: lint + build geçti** — TypeScript 0 hata, Vite üretim derlemesi 0 hata.

Beş ham kare çalışan uygulamadan alındı; tüm kare çiftleri arasında belirgin piksel farkı ölçüldü ve tarayıcı `pageerror` sayısı **0** oldu. Altı PNG `PIL.verify()` ile doğrulandı; kapak ve rozet metinleri OCR ile kontrol edildi. Depoda gizli anahtar, yabancı üretim dosyası veya GitHub Actions iş akışı yoktur.

---

## İmza

<div align="center">

[![Geliştirici](https://img.shields.io/badge/Geli%C5%9Ftirici-Enes%20%C3%96zt%C3%BCrk-D4AF37?style=for-the-badge&logo=github&logoColor=white)](https://github.com/EnesBinMalik)
[![Elmas İmza](https://img.shields.io/badge/Elmas%20%C4%B0mza-Enes%20%C3%96zt%C3%BCrk-F43F5E?style=for-the-badge&logo=diamond&logoColor=white)](https://github.com/EnesBinMalik)

**Bu kod, beş görsel ve elmas tamamlama rozeti Enes Öztürk'ün kişisel imzasını taşır.**

© 2026 Enes Öztürk — Tüm hakları saklıdır.

</div>
