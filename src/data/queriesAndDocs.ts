import { SqlQuerySpec } from '../types/database';

export const SQL_QUERIES: SqlQuerySpec[] = [
  {
    id: 'q-aylik-maliyet',
    code: 'Q_Aylik_Bakim_Maliyeti',
    title: 'Aylık Bakım Maliyeti ve Ciro Analizi',
    category: 'Maliyet',
    description:
      'Bakım kayıtlarını yıl-ay bazında gruplayarak toplam işçilik, parça maliyeti ve genel servis cirosunu hesaplar.',
    businessQuestion:
      'Atölyemizin aylık parça tüketimi ile işçilik geliri dengesi nedir?',
    sql: `SELECT
  YEAR("B"."Gelis_Tarihi") AS "Yil",
  MONTH("B"."Gelis_Tarihi") AS "Ay",
  COUNT("B"."Bakim_ID") AS "Islem_Sayisi",
  SUM("B"."Iscilik_Ucreti") AS "Toplam_Iscilik",
  SUM(COALESCE("B"."Parca_Adedi" * "P"."Birim_Fiyat", 0)) AS "Toplam_Parca_Maliyeti",
  SUM("B"."Iscilik_Ucreti" + COALESCE("B"."Parca_Adedi" * "P"."Birim_Fiyat", 0)) AS "Genel_Toplam"
FROM "Bakim_Kayitlari" AS "B"
LEFT JOIN "Parcalar" AS "P"
  ON "B"."Parca_ID" = "P"."Parca_ID"
GROUP BY YEAR("B"."Gelis_Tarihi"), MONTH("B"."Gelis_Tarihi")
ORDER BY "Yil" DESC, "Ay" DESC;`,
    columns: [
      { key: 'Donem', label: 'Dönem (Yıl-Ay)', align: 'left', format: 'text' },
      { key: 'Islem_Sayisi', label: 'İşlem Adedi', align: 'right', format: 'number' },
      { key: 'Toplam_Iscilik', label: 'İşçilik Toplamı', align: 'right', format: 'currency' },
      { key: 'Toplam_Parca_Maliyeti', label: 'Parça Maliyeti', align: 'right', format: 'currency' },
      { key: 'Genel_Toplam', label: 'Genel Toplam', align: 'right', format: 'currency' },
    ],
    evaluate: (db) => {
      const partMap = new Map(db.parcalar.map((p) => [p.Parca_ID, p]));
      const groups = new Map<
        string,
        { Yil: number; Ay: number; Islem_Sayisi: number; Toplam_Iscilik: number; Toplam_Parca_Maliyeti: number }
      >();

      for (const b of db.bakimKayitlari) {
        const [yStr, mStr] = b.Gelis_Tarihi.split('-');
        const y = Number(yStr);
        const m = Number(mStr);
        const key = `${yStr}-${mStr}`;
        const partCost =
          b.Parca_ID !== null ? b.Parca_Adedi * (partMap.get(b.Parca_ID)?.Birim_Fiyat ?? 0) : 0;

        const prev = groups.get(key) ?? {
          Yil: y,
          Ay: m,
          Islem_Sayisi: 0,
          Toplam_Iscilik: 0,
          Toplam_Parca_Maliyeti: 0,
        };
        prev.Islem_Sayisi += 1;
        prev.Toplam_Iscilik += b.Iscilik_Ucreti;
        prev.Toplam_Parca_Maliyeti += partCost;
        groups.set(key, prev);
      }

      const monthNames = [
        '',
        'Ocak',
        'Şubat',
        'Mart',
        'Nisan',
        'Mayıs',
        'Haziran',
        'Temmuz',
        'Ağustos',
        'Eylül',
        'Ekim',
        'Kasım',
        'Aralık',
      ];

      return Array.from(groups.values())
        .sort((a, b) => (b.Yil !== a.Yil ? b.Yil - a.Yil : b.Ay - a.Ay))
        .map((g) => ({
          Donem: `${g.Yil} ${monthNames[g.Ay] ?? g.Ay}`,
          Islem_Sayisi: g.Islem_Sayisi,
          Toplam_Iscilik: g.Toplam_Iscilik,
          Toplam_Parca_Maliyeti: g.Toplam_Parca_Maliyeti,
          Genel_Toplam: g.Toplam_Iscilik + g.Toplam_Parca_Maliyeti,
        }));
    },
  },
  {
    id: 'q-garanti-durumu',
    code: 'Q_Garanti_Durumu_Denetimi',
    title: 'Cihaz Garanti Durumu ve Kalan Süre Denetimi',
    category: 'Garanti',
    description:
      'Bakım geliş tarihini cihazın garanti bitiş tarihi ile karşılaştırarak işlemin garanti içi veya dışı olduğunu sınıflandırır.',
    businessQuestion:
      'Hangi servis işlemleri garanti kapsamında ücretsiz yapıldı, hangi cihazların garantisi sona erdi?',
    sql: `SELECT
  "B"."Bakim_ID",
  "M"."Ad_Soyad" AS "Musteri",
  "C"."Marka" || ' ' || "C"."Model" AS "Cihaz",
  "C"."Seri_No",
  "B"."Gelis_Tarihi",
  "C"."Garanti_Bitis",
  CASE
    WHEN "B"."Gelis_Tarihi" <= "C"."Garanti_Bitis" THEN 'Garanti Kapsamında'
    ELSE 'Garanti Dışı'
  END AS "Garanti_Durumu",
  DATEDIFF('dd', "B"."Gelis_Tarihi", "C"."Garanti_Bitis") AS "Kalan_Gun"
FROM "Bakim_Kayitlari" AS "B"
INNER JOIN "Cihazlar" AS "C" ON "B"."Cihaz_ID" = "C"."Cihaz_ID"
INNER JOIN "Musteriler" AS "M" ON "C"."Musteri_ID" = "M"."Musteri_ID"
ORDER BY "B"."Gelis_Tarihi" DESC;`,
    columns: [
      { key: 'Bakim_ID', label: 'Fiş #', align: 'right', format: 'number' },
      { key: 'Musteri', label: 'Müşteri', align: 'left', format: 'text' },
      { key: 'Cihaz', label: 'Cihaz', align: 'left', format: 'text' },
      { key: 'Gelis_Tarihi', label: 'Geliş Tarihi', align: 'left', format: 'text' },
      { key: 'Garanti_Bitis', label: 'Garanti Bitiş', align: 'left', format: 'text' },
      { key: 'Garanti_Durumu', label: 'Kapsam', align: 'left', format: 'text' },
      { key: 'Kalan_Gun', label: 'Fark (Gün)', align: 'right', format: 'number' },
    ],
    evaluate: (db) => {
      const cihazMap = new Map(db.cihazlar.map((c) => [c.Cihaz_ID, c]));
      const musteriMap = new Map(db.musteriler.map((m) => [m.Musteri_ID, m]));

      return [...db.bakimKayitlari]
        .sort((a, b) => b.Gelis_Tarihi.localeCompare(a.Gelis_Tarihi))
        .map((b) => {
          const c = cihazMap.get(b.Cihaz_ID);
          const m = c ? musteriMap.get(c.Musteri_ID) : undefined;
          const gelis = new Date(b.Gelis_Tarihi).getTime();
          const bitis = c ? new Date(c.Garanti_Bitis).getTime() : gelis;
          const diffDays = Math.round((bitis - gelis) / (1000 * 60 * 60 * 24));
          return {
            Bakim_ID: b.Bakim_ID,
            Musteri: m?.Firma_Adi ? `${m.Ad_Soyad} (${m.Firma_Adi})` : m?.Ad_Soyad ?? '-',
            Cihaz: c ? `${c.Marka} ${c.Model}` : '-',
            Gelis_Tarihi: b.Gelis_Tarihi,
            Garanti_Bitis: c?.Garanti_Bitis ?? '-',
            Garanti_Durumu: diffDays >= 0 ? 'Garanti Kapsamında' : 'Garanti Dışı',
            Kalan_Gun: diffDays,
          };
        });
    },
  },
  {
    id: 'q-tekrarlayan-arizalar',
    code: 'Q_Tekrarlayan_Arizalar',
    title: 'Tekrarlayan Arızalar (Kronik Cihaz Tespiti)',
    category: 'Arıza Analizi',
    description:
      'Servise 2 veya daha fazla kez gelen cihazları ve toplam kümülatif onarım maliyetlerini HAVING filtresiyle listeler.',
    businessQuestion:
      'Aynı cihaz sürekli aynı veya benzer arızalarla geri geliyor mu? Değişim önerilmesi gereken cihazlar hangileri?',
    sql: `SELECT
  "C"."Cihaz_ID",
  "M"."Ad_Soyad" || COALESCE(' - ' || "M"."Firma_Adi", '') AS "Musteri",
  "C"."Cihaz_Turu",
  "C"."Marka" || ' ' || "C"."Model" AS "Marka_Model",
  "C"."Seri_No",
  COUNT("B"."Bakim_ID") AS "Servis_Sayisi",
  MAX("B"."Gelis_Tarihi") AS "Son_Gelis",
  SUM("B"."Iscilik_Ucreti" + COALESCE("B"."Parca_Adedi" * "P"."Birim_Fiyat", 0)) AS "Kumulatif_Maliyet"
FROM "Cihazlar" AS "C"
INNER JOIN "Musteriler" AS "M" ON "C"."Musteri_ID" = "M"."Musteri_ID"
INNER JOIN "Bakim_Kayitlari" AS "B" ON "C"."Cihaz_ID" = "B"."Cihaz_ID"
LEFT JOIN "Parcalar" AS "P" ON "B"."Parca_ID" = "P"."Parca_ID"
GROUP BY "C"."Cihaz_ID", "M"."Ad_Soyad", "M"."Firma_Adi", "C"."Cihaz_Turu", "C"."Marka", "C"."Model", "C"."Seri_No"
HAVING COUNT("B"."Bakim_ID") >= 2
ORDER BY "Servis_Sayisi" DESC, "Kumulatif_Maliyet" DESC;`,
    columns: [
      { key: 'Musteri', label: 'Müşteri / İşletme', align: 'left', format: 'text' },
      { key: 'Marka_Model', label: 'Cihaz Marka & Model', align: 'left', format: 'text' },
      { key: 'Seri_No', label: 'Seri No', align: 'left', format: 'text' },
      { key: 'Servis_Sayisi', label: 'Arıza Tekrarı', align: 'right', format: 'number' },
      { key: 'Son_Gelis', label: 'Son Geliş', align: 'left', format: 'text' },
      { key: 'Kumulatif_Maliyet', label: 'Toplam Harcama', align: 'right', format: 'currency' },
    ],
    evaluate: (db) => {
      const partMap = new Map(db.parcalar.map((p) => [p.Parca_ID, p]));
      const musteriMap = new Map(db.musteriler.map((m) => [m.Musteri_ID, m]));

      return db.cihazlar
        .map((c) => {
          const logs = db.bakimKayitlari.filter((b) => b.Cihaz_ID === c.Cihaz_ID);
          if (logs.length < 2) return null;
          const m = musteriMap.get(c.Musteri_ID);
          const total = logs.reduce((acc, b) => {
            const pCost =
              b.Parca_ID !== null ? b.Parca_Adedi * (partMap.get(b.Parca_ID)?.Birim_Fiyat ?? 0) : 0;
            return acc + b.Iscilik_Ucreti + pCost;
          }, 0);
          const sonGelis = logs.map((l) => l.Gelis_Tarihi).sort().reverse()[0];
          return {
            Musteri: m?.Firma_Adi ? `${m.Ad_Soyad} — ${m.Firma_Adi}` : m?.Ad_Soyad ?? '-',
            Marka_Model: `${c.Marka} ${c.Model}`,
            Seri_No: c.Seri_No,
            Servis_Sayisi: logs.length,
            Son_Gelis: sonGelis,
            Kumulatif_Maliyet: total,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => b.Servis_Sayisi - a.Servis_Sayisi || b.Kumulatif_Maliyet - a.Kumulatif_Maliyet);
    },
  },
  {
    id: 'q-teknisyen-performans',
    code: 'Q_Teknisyen_Performans',
    title: 'Teknisyen İş Yükü ve Ortalama Çözüm Süresi',
    category: 'Performans',
    description:
      'Her teknisyenin üstlendiği toplam iş emrini, tamamladığı kayıt sayısını, ortalama çözüm süresini (gün) ve ürettiği işçilik cirosunu ölçer.',
    businessQuestion:
      'Teknisyenler arası iş yükü dağılımı ve ortalama onarım süresi performansı nasıldır?',
    sql: `SELECT
  "T"."Ad_Soyad" AS "Teknisyen",
  "T"."Uzmanlik_Alani",
  COUNT("B"."Bakim_ID") AS "Toplam_Is",
  SUM(CASE WHEN "B"."Durum" IN ('Tamamlandı', 'Teslim Edildi') THEN 1 ELSE 0 END) AS "Tamamlanan",
  AVG(CAST(DATEDIFF('dd', "B"."Gelis_Tarihi", "B"."Tamamlanma_Tarihi") AS DECIMAL(10,1))) AS "Ort_Cozum_Gun",
  SUM("B"."Iscilik_Ucreti") AS "Iscilik_Cirosu"
FROM "Teknisyenler" AS "T"
LEFT JOIN "Bakim_Kayitlari" AS "B" ON "T"."Teknisyen_ID" = "B"."Teknisyen_ID"
GROUP BY "T"."Teknisyen_ID", "T"."Ad_Soyad", "T"."Uzmanlik_Alani"
ORDER BY "Toplam_Is" DESC, "Iscilik_Cirosu" DESC;`,
    columns: [
      { key: 'Teknisyen', label: 'Teknisyen', align: 'left', format: 'text' },
      { key: 'Uzmanlik_Alani', label: 'Uzmanlık Alanı', align: 'left', format: 'text' },
      { key: 'Toplam_Is', label: 'Atanan İş', align: 'right', format: 'number' },
      { key: 'Tamamlanan', label: 'Tamamlanan', align: 'right', format: 'number' },
      { key: 'Ort_Cozum_Gun', label: 'Ort. Süre (Gün)', align: 'right', format: 'text' },
      { key: 'Iscilik_Cirosu', label: 'İşçilik Cirosu', align: 'right', format: 'currency' },
    ],
    evaluate: (db) => {
      return db.teknisyenler
        .map((t) => {
          const jobs = db.bakimKayitlari.filter((b) => b.Teknisyen_ID === t.Teknisyen_ID);
          const done = jobs.filter((b) => b.Durum === 'Tamamlandı' || b.Durum === 'Teslim Edildi');
          const durations = done
            .filter((b) => b.Tamamlanma_Tarihi !== null)
            .map((b) => {
              const start = new Date(b.Gelis_Tarihi).getTime();
              const end = new Date(b.Tamamlanma_Tarihi!).getTime();
              return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
            });
          const avgDays =
            durations.length > 0
              ? (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(1)
              : '0.0';
          const ciro = jobs.reduce((a, b) => a + b.Iscilik_Ucreti, 0);

          return {
            Teknisyen: t.Aktif_Durum ? t.Ad_Soyad : `${t.Ad_Soyad} (Pasif)`,
            Uzmanlik_Alani: t.Uzmanlik_Alani,
            Toplam_Is: jobs.length,
            Tamamlanan: done.length,
            Ort_Cozum_Gun: jobs.length > 0 ? `${avgDays} gün` : '-',
            Iscilik_Cirosu: ciro,
          };
        })
        .sort((a, b) => b.Toplam_Is - a.Toplam_Is || b.Iscilik_Cirosu - a.Iscilik_Cirosu);
    },
  },
  {
    id: 'q-kritik-stok',
    code: 'Q_Kritik_Stok_Ve_Tuketim',
    title: 'Kritik Stok Eşiği ve Parça Tüketim Raporu',
    category: 'Stok',
    description:
      'Stok miktarı kritik seviyenin altına düşen veya sınırda olan yedek parçaları kullanım istatistikleriyle birlikte sıralar.',
    businessQuestion:
      'Hangi yedek parçalar için acil satın alma siparişi açılmalı?',
    sql: `SELECT
  "P"."Parca_Kodu",
  "P"."Parca_Adi",
  "P"."Stok_Miktari",
  "P"."Kritik_Stok",
  "P"."Birim_Fiyat",
  COALESCE(SUM("B"."Parca_Adedi"), 0) AS "Toplam_Kullanilan",
  CASE
    WHEN "P"."Stok_Miktari" <= "P"."Kritik_Stok" THEN 'KRİTİK - SİPARİŞ VER'
    ELSE 'Stok Yeterli'
  END AS "Stok_Durumu"
FROM "Parcalar" AS "P"
LEFT JOIN "Bakim_Kayitlari" AS "B" ON "P"."Parca_ID" = "B"."Parca_ID"
GROUP BY "P"."Parca_ID", "P"."Parca_Kodu", "P"."Parca_Adi", "P"."Stok_Miktari", "P"."Kritik_Stok", "P"."Birim_Fiyat"
ORDER BY ("P"."Stok_Miktari" - "P"."Kritik_Stok") ASC;`,
    columns: [
      { key: 'Parca_Kodu', label: 'Stok Kodu', align: 'left', format: 'text' },
      { key: 'Parca_Adi', label: 'Parça Adı', align: 'left', format: 'text' },
      { key: 'Stok_Miktari', label: 'Mevcut', align: 'right', format: 'number' },
      { key: 'Kritik_Stok', label: 'Kritik Eşik', align: 'right', format: 'number' },
      { key: 'Toplam_Kullanilan', label: 'Tüketim', align: 'right', format: 'number' },
      { key: 'Birim_Fiyat', label: 'Birim Fiyat', align: 'right', format: 'currency' },
      { key: 'Stok_Durumu', label: 'Durum', align: 'left', format: 'text' },
    ],
    evaluate: (db) => {
      return [...db.parcalar]
        .sort((a, b) => a.Stok_Miktari - a.Kritik_Stok - (b.Stok_Miktari - b.Kritik_Stok))
        .map((p) => {
          const used = db.bakimKayitlari
            .filter((b) => b.Parca_ID === p.Parca_ID)
            .reduce((sum, b) => sum + b.Parca_Adedi, 0);
          return {
            Parca_Kodu: p.Parca_Kodu,
            Parca_Adi: p.Parca_Adi,
            Stok_Miktari: p.Stok_Miktari,
            Kritik_Stok: p.Kritik_Stok,
            Toplam_Kullanilan: used,
            Birim_Fiyat: p.Birim_Fiyat,
            Stok_Durumu: p.Stok_Miktari <= p.Kritik_Stok ? 'KRİTİK — Sipariş Ver' : 'Stok Yeterli',
          };
        });
    },
  },
  {
    id: 'q-kayseri-bolgesel',
    code: 'Q_Kayseri_Bolgesel_Dagilim',
    title: 'Kayseri İlçe ve Sanayi Bölgesi Bazlı Servis Yoğunluğu',
    category: 'Bölgesel',
    description:
      'Kayseri ilçeleri ve Organize Sanayi Bölgesi bazında müşteri, kayıtlı cihaz ve toplam servis hacmini analiz eder.',
    businessQuestion:
      'Kayseri içinde hangi sanayi veya yerleşim bölgelerinden daha fazla servis talebi alıyoruz?',
    sql: `SELECT
  "M"."Ilce",
  COUNT(DISTINCT "M"."Musteri_ID") AS "Musteri_Sayisi",
  COUNT(DISTINCT "C"."Cihaz_ID") AS "Cihaz_Sayisi",
  COUNT("B"."Bakim_ID") AS "Servis_Kaydi",
  SUM(COALESCE("B"."Iscilik_Ucreti", 0) + COALESCE("B"."Parca_Adedi" * "P"."Birim_Fiyat", 0)) AS "Bolge_Cirosu"
FROM "Musteriler" AS "M"
LEFT JOIN "Cihazlar" AS "C" ON "M"."Musteri_ID" = "C"."Musteri_ID"
LEFT JOIN "Bakim_Kayitlari" AS "B" ON "C"."Cihaz_ID" = "B"."Cihaz_ID"
LEFT JOIN "Parcalar" AS "P" ON "B"."Parca_ID" = "P"."Parca_ID"
GROUP BY "M"."Ilce"
ORDER BY "Bolge_Cirosu" DESC;`,
    columns: [
      { key: 'Ilce', label: 'Kayseri Bölge / İlçe', align: 'left', format: 'text' },
      { key: 'Musteri_Sayisi', label: 'Müşteri', align: 'right', format: 'number' },
      { key: 'Cihaz_Sayisi', label: 'Cihaz', align: 'right', format: 'number' },
      { key: 'Servis_Kaydi', label: 'Bakım Kaydı', align: 'right', format: 'number' },
      { key: 'Bolge_Cirosu', label: 'Bölge Cirosu', align: 'right', format: 'currency' },
    ],
    evaluate: (db) => {
      const partMap = new Map(db.parcalar.map((p) => [p.Parca_ID, p]));
      const ilceler = Array.from(new Set(db.musteriler.map((m) => m.Ilce)));

      return ilceler
        .map((ilce) => {
          const custs = db.musteriler.filter((m) => m.Ilce === ilce);
          const custIds = new Set(custs.map((c) => c.Musteri_ID));
          const devices = db.cihazlar.filter((d) => custIds.has(d.Musteri_ID));
          const devIds = new Set(devices.map((d) => d.Cihaz_ID));
          const logs = db.bakimKayitlari.filter((b) => devIds.has(b.Cihaz_ID));
          const ciro = logs.reduce((acc, b) => {
            const pCost =
              b.Parca_ID !== null ? b.Parca_Adedi * (partMap.get(b.Parca_ID)?.Birim_Fiyat ?? 0) : 0;
            return acc + b.Iscilik_Ucreti + pCost;
          }, 0);
          return {
            Ilce: ilce,
            Musteri_Sayisi: custs.length,
            Cihaz_Sayisi: devices.length,
            Servis_Kaydi: logs.length,
            Bolge_Cirosu: ciro,
          };
        })
        .sort((a, b) => b.Bolge_Cirosu - a.Bolge_Cirosu);
    },
  },
];

export const BASE_BUILD_STEPS = [
  {
    step: '01',
    title: 'Yeni .odb Veritabanı Oluşturma (HSQLDB Embedded)',
    detail:
      'Apache OpenOffice Base açılır > "Yeni bir veritabanı oluştur" seçilir > HSQLDB Gömülü motoru ile "Kayseri_Teknik_Servis.odb" olarak kaydedilir.',
  },
  {
    step: '02',
    title: 'Tabloların Tasarım Görünümünde veya DDL ile Kurulumu',
    detail:
      'Ana tablolar (Musteriler, Teknisyenler, Parcalar) önce, bağımlı tablolar (Cihazlar, Bakim_Kayitlari) sonra oluşturulur. Alternatif olarak Araçlar > SQL penceresinden dışa aktarılan HSQLDB betiği tek seferde çalıştırılır.',
  },
  {
    step: '03',
    title: 'Birincil Anahtarlar ve İlişki Düzenleyici (1:N)',
    detail:
      'Araçlar > İlişkiler menüsünden 5 tablo tuvale eklenir. Musteriler→Cihazlar, Cihazlar→Bakim_Kayitlari, Teknisyenler→Bakim_Kayitlari ve Parcalar→Bakim_Kayitlari arasında Güncellemede Basamakla (CASCADE), Silmede Eylem Yok (RESTRICT) atanır.',
  },
  {
    step: '04',
    title: 'Veri Doğrulama & CHECK Kısıtlamaları',
    detail:
      'Negatif stok, garanti bitiş tarihinin satın alma tarihinden önce olması ve geçersiz durum metinlerini engellemek için HSQLDB CHECK kısıtlamaları ile Form düzeyinde Liste Kutusu (List Box) zorunluluğu tanımlanır.',
  },
  {
    step: '05',
    title: 'Ana/Alt Form (Master-Detail) Tasarımı',
    detail:
      'Form Sihirbazı ile "F_Servis_Kabul_Ve_Bakim" ve "F_Musteri_Ve_Cihazlar" formları oluşturulur. Yabancı anahtarlar kullanıcıya ID yerine okunabilir ad gösterecek şekilde SQL tabanlı Liste Kutusu ile bağlanır.',
  },
  {
    step: '06',
    title: 'SQL Sorguları ve Yönetim Raporları',
    detail:
      'Sorgular bölümünde aylık maliyet, garanti durumu ve kronik arıza SQL sorguları kaydedilir; Rapor Oluşturucu ile aylık özet ve cihaz servis karnesi PDF çıktısına hazır hale getirilir.',
  },
];

export const FORM_BLUEPRINTS = [
  {
    formName: 'F_Musteri_Ve_Cihazlar',
    title: 'Müşteri Kartı ve Bağlı Cihazlar (Ana Form + Alt Form)',
    mainTable: 'Musteriler',
    subFormTable: 'Cihazlar',
    linkFields: 'Musteri_ID ⇄ Musteri_ID',
    controls: [
      'Ilce alanı: Sabit Liste Kutusu (Melikgazi, Kocasinan, Talas, Hacılar, İncesu, Kayseri OSB)',
      'Kayit_Tarihi: Tarih Alanı (Açılır Takvim = Evet, Varsayılan = Bugün)',
      'Alt Form (Tablo Denetimi): Seçili müşteriye ait tüm Cihazlar satır bazında düzenlenir',
    ],
  },
  {
    formName: 'F_Servis_Kabul_Ve_Bakim',
    title: 'Teknik Servis İş Emri ve Bakım Kayıt Formu',
    mainTable: 'Bakim_Kayitlari',
    subFormTable: 'Doğrudan Kayıt + Hesaplanan Maliyet',
    linkFields: 'Cihaz_ID / Teknisyen_ID / Parca_ID (List Box)',
    controls: [
      'Cihaz_ID Liste Kutusu SQL: SELECT "Marka" || \' \' || "Model" || \' (\' || "Seri_No" || \')\', "Cihaz_ID" FROM "Cihazlar" ORDER BY "Marka"',
      'Teknisyen_ID Liste Kutusu SQL: SELECT "Ad_Soyad", "Teknisyen_ID" FROM "Teknisyenler" WHERE "Aktif_Durum" = TRUE ORDER BY "Ad_Soyad"',
      'Parca_ID Liste Kutusu SQL: SELECT "Parca_Kodu" || \' - \' || "Parca_Adi", "Parca_ID" FROM "Parcalar" ORDER BY "Parca_Adi"',
      'Durum: Açılır Liste (Beklemede, İncelemede, Parça Bekliyor, Tamamlandı, Teslim Edildi)',
    ],
  },
  {
    formName: 'F_Parca_Stok_Yonetimi',
    title: 'Yedek Parça Envanter ve Kritik Stok Formu',
    mainTable: 'Parcalar',
    subFormTable: 'Yok (Tekil Tablo Formu)',
    linkFields: 'Doğrudan Parca_ID',
    controls: [
      'Stok_Miktari & Kritik_Stok: Sayısal Alan (Min Değer = 0, Döndürme Düğmesi = Evet)',
      'Birim_Fiyat: Para Birimi Alanı (Simge = ₺, Ondalık = 2)',
      'Koşullu Görünüm: Stok_Miktari <= Kritik_Stok olduğunda uyarı vurgusu',
    ],
  },
];

export const LINKEDIN_KIT = {
  projectTitle: 'Kayseri Teknik Servis ve Bakım Kayıt Veritabanı (OpenOffice Base & HSQLDB)',
  projectSummaryTr: `Küçük ve orta ölçekli bir endüstriyel otomasyon ve teknik servis atölyesinin cihaz kabul, parça stok, teknisyen görevlendirme ve garanti süreçlerini yönetmek amacıyla Apache OpenOffice Base (gömülü HSQLDB) üzerinde 3NF (Üçüncü Normal Form) kurallarına uygun sıfırdan tasarlanmış ilişkisel veritabanı projesi.

Öne Çıkan Teknik Kazanımlar:
• 5 İlişkisel Tablo ve Referans Bütünlüğü: Musteriler, Cihazlar, Teknisyenler, Parcalar ve Bakim_Kayitlari tabloları arasında 1:N ilişkiler (ON UPDATE CASCADE / ON DELETE RESTRICT) kurgulandı.
• Veri Doğrulama ve Kısıtlamalar: Seri no ve telefon tekilliği (UNIQUE), garanti bitiş tarihinin satın alma tarihinden önce olamaması, negatif stok/ücret engeli ve parça-adet tutarlılığı CHECK kısıtlamalarıyla güvence altına alındı.
• İleri Düzey SQL Sorguları: Aylık işçilik ve parça maliyet analizi, garanti kapsam denetimi (DATEDIFF & CASE), kronik arıza tespiti (HAVING COUNT >= 2), teknisyen performansı ve kritik stok uyarı sorguları geliştirildi.
• Form ve Rapor Tasarımı: SQL tabanlı Liste Kutuları (List Box) ile kullanıcı dostu ana/alt formlar ve yönetime yönelik yazdırılabilir servis maliyet raporları oluşturuldu.`,
  postDraftTr: `Endüstriyel otomasyon saha tecrübesini, yazılım ve görsel iletişim tasarımı bakış açısıyla birleştiren yeni bir veri yönetimi çalışması: "Kayseri Teknik Servis ve Bakım Kayıt Veritabanı" (OpenOffice Base / HSQLDB).

Bir teknik servis atölyesinde en büyük karmaşa; cihazın garanti durumunu, tekrarlayan arızaları ve değişen yedek parça maliyetlerini tek noktadan izleyememektir. Bu projede sıfırdan 3NF uyumlu 5 tablolu ilişkisel bir .odb mimarisi kurguladım:

1. Tablo Mimarisi: Musteriler, Cihazlar, Teknisyenler, Parcalar ve Bakim_Kayitlari.
2. Veri Bütünlüğü: CHECK kısıtlamaları (tarih mantığı, negatif stok engeli, durum doğrulama) ve 1:N referans kuralları.
3. Karar Destek SQL Sorguları: Aylık maliyet dökümü, garanti içi/dışı ayrımı, kronik arıza veren cihazların tespiti ve kritik stok takibi.
4. Kullanılabilir Arayüz: Ana/Alt formlar ve okunabilir yönetim raporları.

Tüm DDL betiğini, örnek Kayseri OSB veri setini ve şema dokümantasyonunu portföyüme ekledim. Veri modelleme ve açık kaynak veritabanı araçları üzerine görüşlerinizi beklerim.

#VeritabanıTasarımı #OpenOfficeBase #SQL #HSQLDB #TeknikServis #EndüstriyelOtomasyon #BilgisayarProgramcılığı #Kayseri`,
  screenshotPlan: [
    '1. Görsel (Kapak): İlişkisel Şema & ER Diyagramı — 5 tablonun PK/FK bağlantıları ve kardinalite okları net görünecek şekilde.',
    '2. Görsel: SQL Sorgu Laboratuvarı — "Aylık Bakım Maliyeti" veya "Tekrarlayan Arızalar" sorgu kodu + altındaki temiz sonuç tablosu.',
    '3. Görsel: Ana/Alt Veri Giriş Formu — Müşteri/Cihaz seçimi yapılan liste kutuları ve canlı maliyet özeti.',
    '4. Görsel: Yönetim Raporu Önizlemesi — Aylık servis cirosu ve garanti denetim çıktısı.',
  ],
};
