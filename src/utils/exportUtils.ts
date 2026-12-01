import { DatabaseState, TableName } from '../types/database';
import { TABLE_SCHEMAS, generateTableDDL } from '../data/databaseSchema';
import { SQL_QUERIES } from '../data/queriesAndDocs';

export function formatCurrencyTRY(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTR(isoDate: string | null): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function escapeSqlValue(val: string | number | boolean | null): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'number') return String(val);
  return `'${String(val).replace(/'/g, "''")}'`;
}

export function generateFullHsqlScript(db: DatabaseState): string {
  const sections: string[] = [];

  sections.push(
    `-- ============================================================================`,
    `-- KAYSERİ TEKNİK SERVİS VE BAKIM KAYIT VERİTABANI (OpenOffice Base / HSQLDB)`,
    `-- Hazırlayan: Enes Öztürk`,
    `-- Kullanım: OpenOffice Base > Araçlar > SQL... penceresine yapıştırıp çalıştırın.`,
    `-- ============================================================================\n`
  );

  // Drop in reverse dependency order for clean re-runs
  sections.push(
    `-- İsteğe bağlı temiz kurulum için önce bağımlı tablolar:`,
    `-- DROP TABLE "Bakim_Kayitlari" IF EXISTS;`,
    `-- DROP TABLE "Cihazlar" IF EXISTS;`,
    `-- DROP TABLE "Parcalar" IF EXISTS;`,
    `-- DROP TABLE "Teknisyenler" IF EXISTS;`,
    `-- DROP TABLE "Musteriler" IF EXISTS;\n`
  );

  // DDL in dependency order: Musteriler, Teknisyenler, Parcalar, Cihazlar, Bakim_Kayitlari
  const orderedNames: TableName[] = [
    'Musteriler',
    'Teknisyenler',
    'Parcalar',
    'Cihazlar',
    'Bakim_Kayitlari',
  ];

  for (const name of orderedNames) {
    const schema = TABLE_SCHEMAS.find((s) => s.tableName === name);
    if (schema) {
      sections.push(`-- Tablo: ${name}`);
      sections.push(generateTableDDL(schema) + '\n');
    }
  }

  sections.push(`-- ============================================================================`);
  sections.push(`-- ÖRNEK VERİLER (KAYSERİ TEKNİK SERVİS VERİ SETİ)`);
  sections.push(`-- ============================================================================\n`);

  // Musteriler inserts
  for (const m of db.musteriler) {
    sections.push(
      `INSERT INTO "Musteriler" ("Musteri_ID", "Ad_Soyad", "Firma_Adi", "Telefon", "Eposta", "Ilce", "Adres", "Kayit_Tarihi") VALUES (${m.Musteri_ID}, ${escapeSqlValue(m.Ad_Soyad)}, ${escapeSqlValue(m.Firma_Adi)}, ${escapeSqlValue(m.Telefon)}, ${escapeSqlValue(m.Eposta)}, ${escapeSqlValue(m.Ilce)}, ${escapeSqlValue(m.Adres)}, ${escapeSqlValue(m.Kayit_Tarihi)});`
    );
  }
  sections.push('');

  // Teknisyenler inserts
  for (const t of db.teknisyenler) {
    sections.push(
      `INSERT INTO "Teknisyenler" ("Teknisyen_ID", "Ad_Soyad", "Uzmanlik_Alani", "Telefon", "Saatlik_Ucret", "Aktif_Durum") VALUES (${t.Teknisyen_ID}, ${escapeSqlValue(t.Ad_Soyad)}, ${escapeSqlValue(t.Uzmanlik_Alani)}, ${escapeSqlValue(t.Telefon)}, ${t.Saatlik_Ucret.toFixed(2)}, ${escapeSqlValue(t.Aktif_Durum)});`
    );
  }
  sections.push('');

  // Parcalar inserts
  for (const p of db.parcalar) {
    sections.push(
      `INSERT INTO "Parcalar" ("Parca_ID", "Parca_Kodu", "Parca_Adi", "Kategori", "Stok_Miktari", "Kritik_Stok", "Birim_Fiyat", "Tedarikci") VALUES (${p.Parca_ID}, ${escapeSqlValue(p.Parca_Kodu)}, ${escapeSqlValue(p.Parca_Adi)}, ${escapeSqlValue(p.Kategori)}, ${p.Stok_Miktari}, ${p.Kritik_Stok}, ${p.Birim_Fiyat.toFixed(2)}, ${escapeSqlValue(p.Tedarikci)});`
    );
  }
  sections.push('');

  // Cihazlar inserts
  for (const c of db.cihazlar) {
    sections.push(
      `INSERT INTO "Cihazlar" ("Cihaz_ID", "Musteri_ID", "Cihaz_Turu", "Marka", "Model", "Seri_No", "Satin_Alma_Tarihi", "Garanti_Bitis") VALUES (${c.Cihaz_ID}, ${c.Musteri_ID}, ${escapeSqlValue(c.Cihaz_Turu)}, ${escapeSqlValue(c.Marka)}, ${escapeSqlValue(c.Model)}, ${escapeSqlValue(c.Seri_No)}, ${escapeSqlValue(c.Satin_Alma_Tarihi)}, ${escapeSqlValue(c.Garanti_Bitis)});`
    );
  }
  sections.push('');

  // Bakim_Kayitlari inserts
  for (const b of db.bakimKayitlari) {
    sections.push(
      `INSERT INTO "Bakim_Kayitlari" ("Bakim_ID", "Cihaz_ID", "Teknisyen_ID", "Parca_ID", "Parca_Adedi", "Gelis_Tarihi", "Tamamlanma_Tarihi", "Ariza_Tanimi", "Yapilan_Islem", "Iscilik_Ucreti", "Durum") VALUES (${b.Bakim_ID}, ${b.Cihaz_ID}, ${b.Teknisyen_ID}, ${escapeSqlValue(b.Parca_ID)}, ${b.Parca_Adedi}, ${escapeSqlValue(b.Gelis_Tarihi)}, ${escapeSqlValue(b.Tamamlanma_Tarihi)}, ${escapeSqlValue(b.Ariza_Tanimi)}, ${escapeSqlValue(b.Yapilan_Islem)}, ${b.Iscilik_Ucreti.toFixed(2)}, ${escapeSqlValue(b.Durum)});`
    );
  }
  sections.push('');

  // Reset IDENTITY sequences so next auto-increment doesn't collide
  sections.push(`-- Otomatik kimlik sayaçlarını güncel maksimum değerin üzerine çekme:`);
  sections.push(`ALTER TABLE "Musteriler" ALTER COLUMN "Musteri_ID" RESTART WITH ${db.musteriler.length + 1};`);
  sections.push(`ALTER TABLE "Teknisyenler" ALTER COLUMN "Teknisyen_ID" RESTART WITH ${db.teknisyenler.length + 1};`);
  sections.push(`ALTER TABLE "Parcalar" ALTER COLUMN "Parca_ID" RESTART WITH ${db.parcalar.length + 1};`);
  sections.push(`ALTER TABLE "Cihazlar" ALTER COLUMN "Cihaz_ID" RESTART WITH ${db.cihazlar.length + 1};`);
  sections.push(`ALTER TABLE "Bakim_Kayitlari" ALTER COLUMN "Bakim_ID" RESTART WITH ${db.bakimKayitlari.length + 1};\n`);

  sections.push(`-- ============================================================================`);
  sections.push(`-- KAYITLI ANALİZ SORGULARI (Sorgular > SQL Görünümünde Oluştur)`);
  sections.push(`-- ============================================================================\n`);
  for (const q of SQL_QUERIES) {
    sections.push(`-- [${q.code}] ${q.title}`);
    sections.push(q.sql + '\n');
  }

  return sections.join('\n');
}

export function generateTableCsv(db: DatabaseState, tableName: TableName): string {
  const rowsMap: Record<TableName, Record<string, unknown>[]> = {
    Musteriler: db.musteriler as unknown as Record<string, unknown>[],
    Cihazlar: db.cihazlar as unknown as Record<string, unknown>[],
    Teknisyenler: db.teknisyenler as unknown as Record<string, unknown>[],
    Parcalar: db.parcalar as unknown as Record<string, unknown>[],
    Bakim_Kayitlari: db.bakimKayitlari as unknown as Record<string, unknown>[],
  };

  const rows = rowsMap[tableName];
  if (!rows || rows.length === 0) return '';

  const headers = Object.keys(rows[0]);
  const escapeCsvCell = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes(',')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  // Semicolon delimiter works seamlessly with Turkish locale OpenOffice Calc/Base imports
  const csvLines = [
    headers.join(';'),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(';')),
  ];

  // UTF-8 BOM for clean Turkish character rendering
  return '\uFEFF' + csvLines.join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
