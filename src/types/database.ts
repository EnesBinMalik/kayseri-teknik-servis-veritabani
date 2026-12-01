export type TableName =
  | 'Musteriler'
  | 'Cihazlar'
  | 'Teknisyenler'
  | 'Parcalar'
  | 'Bakim_Kayitlari';

export interface Musteri {
  Musteri_ID: number;
  Ad_Soyad: string;
  Firma_Adi: string | null;
  Telefon: string;
  Eposta: string;
  Ilce: 'Melikgazi' | 'Kocasinan' | 'Talas' | 'Hacılar' | 'İncesu' | 'Kayseri OSB';
  Adres: string;
  Kayit_Tarihi: string; // YYYY-MM-DD
}

export interface Cihaz {
  Cihaz_ID: number;
  Musteri_ID: number;
  Cihaz_Turu: string;
  Marka: string;
  Model: string;
  Seri_No: string;
  Satin_Alma_Tarihi: string; // YYYY-MM-DD
  Garanti_Bitis: string; // YYYY-MM-DD
}

export interface Teknisyen {
  Teknisyen_ID: number;
  Ad_Soyad: string;
  Uzmanlik_Alani: string;
  Telefon: string;
  Saatlik_Ucret: number;
  Aktif_Durum: boolean;
}

export interface Parca {
  Parca_ID: number;
  Parca_Kodu: string;
  Parca_Adi: string;
  Kategori: string;
  Stok_Miktari: number;
  Kritik_Stok: number;
  Birim_Fiyat: number;
  Tedarikci: string;
}

export type BakimDurumu =
  | 'Beklemede'
  | 'İncelemede'
  | 'Parça Bekliyor'
  | 'Tamamlandı'
  | 'Teslim Edildi';

export interface BakimKaydi {
  Bakim_ID: number;
  Cihaz_ID: number;
  Teknisyen_ID: number;
  Parca_ID: number | null;
  Parca_Adedi: number;
  Gelis_Tarihi: string; // YYYY-MM-DD
  Tamamlanma_Tarihi: string | null; // YYYY-MM-DD
  Ariza_Tanimi: string;
  Yapilan_Islem: string;
  Iscilik_Ucreti: number;
  Durum: BakimDurumu;
}

export interface DatabaseState {
  musteriler: Musteri[];
  cihazlar: Cihaz[];
  teknisyenler: Teknisyen[];
  parcalar: Parca[];
  bakimKayitlari: BakimKaydi[];
}

export interface FieldSpec {
  name: string;
  baseType: string;
  sqlType: string;
  lengthOrFormat: string;
  nullable: boolean;
  keyType: 'PK' | 'FK' | 'UQ' | '-';
  references?: string;
  defaultValue?: string;
  validationRule: string;
  description: string;
}

export interface TableSchemaSpec {
  tableName: TableName;
  displayName: string;
  description: string;
  purpose: string;
  fields: FieldSpec[];
  checkConstraints: string[];
  cascadeRules: string[];
}

export interface RelationSpec {
  id: string;
  fromTable: TableName;
  fromField: string;
  toTable: TableName;
  toField: string;
  cardinality: '1:N';
  onDelete: string;
  onUpdate: string;
  description: string;
}

export interface SqlQuerySpec {
  id: string;
  code: string;
  title: string;
  category: 'Maliyet' | 'Garanti' | 'Arıza Analizi' | 'Performans' | 'Stok' | 'Bölgesel';
  description: string;
  businessQuestion: string;
  sql: string;
  columns: { key: string; label: string; align?: 'left' | 'right'; format?: 'currency' | 'number' | 'text' }[];
  evaluate: (db: DatabaseState) => Record<string, string | number | boolean | null>[];
}

export type ActiveSection =
  | 'overview'
  | 'schema'
  | 'forms'
  | 'queries'
  | 'reports'
  | 'ai-query'
  | 'ai-diagrams';
