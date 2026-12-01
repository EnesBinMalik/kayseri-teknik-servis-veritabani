import React, { useState } from 'react';
import { Plus, Search, AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  BakimDurumu,
  BakimKaydi,
  Cihaz,
  DatabaseState,
  Musteri,
  Parca,
  TableName,
} from '../types/database';
import { FORM_BLUEPRINTS } from '../data/queriesAndDocs';
import { formatCurrencyTRY, formatDateTR } from '../utils/exportUtils';

interface FormsAndDataSectionProps {
  db: DatabaseState;
  onAddBakim: (kayit: Omit<BakimKaydi, 'Bakim_ID'>) => { ok: boolean; message: string };
  onAddMusteri: (musteri: Omit<Musteri, 'Musteri_ID'>) => { ok: boolean; message: string };
  onAddCihaz: (cihaz: Omit<Cihaz, 'Cihaz_ID'>) => { ok: boolean; message: string };
  onAddParca: (parca: Omit<Parca, 'Parca_ID'>) => { ok: boolean; message: string };
  onResetData: () => void;
}

type FormTab = 'bakim' | 'musteri_cihaz' | 'parca';

const BAKIM_DURUMLARI: BakimDurumu[] = [
  'Beklemede',
  'İncelemede',
  'Parça Bekliyor',
  'Tamamlandı',
  'Teslim Edildi',
];

const KAYSERI_ILCELER: Musteri['Ilce'][] = [
  'Kayseri OSB',
  'Melikgazi',
  'Kocasinan',
  'Talas',
  'Hacılar',
  'İncesu',
];

export const FormsAndDataSection: React.FC<FormsAndDataSectionProps> = ({
  db,
  onAddBakim,
  onAddMusteri,
  onAddCihaz,
  onAddParca,
  onResetData,
}) => {
  const [activeForm, setActiveForm] = useState<FormTab>('bakim');
  const [activeTable, setActiveTable] = useState<TableName>('Bakim_Kayitlari');
  const [searchTerm, setSearchTerm] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  // Form 1: Bakim Kaydi state
  const [cihazId, setCihazId] = useState<number>(db.cihazlar[0]?.Cihaz_ID ?? 1);
  const [teknisyenId, setTeknisyenId] = useState<number>(
    db.teknisyenler.find((t) => t.Aktif_Durum)?.Teknisyen_ID ?? 1
  );
  const [parcaId, setParcaId] = useState<string>('');
  const [parcaAdedi, setParcaAdedi] = useState<number>(0);
  const [gelisTarihi, setGelisTarihi] = useState<string>('2026-12-01');
  const [tamamlanmaTarihi, setTamamlanmaTarihi] = useState<string>('');
  const [arizaTanimi, setArizaTanimi] = useState<string>('');
  const [yapilanIslem, setYapilanIslem] = useState<string>('');
  const [iscilikUcreti, setIscilikUcreti] = useState<string>('850');
  const [durum, setDurum] = useState<BakimDurumu>('İncelemede');

  // Form 2A: Musteri state
  const [mAdSoyad, setMAdSoyad] = useState('');
  const [mFirma, setMFirma] = useState('');
  const [mTelefon, setMTelefon] = useState('');
  const [mEposta, setMEposta] = useState('');
  const [mIlce, setMIlce] = useState<Musteri['Ilce']>('Kayseri OSB');
  const [mAdres, setMAdres] = useState('');

  // Form 2B: Cihaz state
  const [cMusteriId, setCMusteriId] = useState<number>(db.musteriler[0]?.Musteri_ID ?? 1);
  const [cTuru, setCTuru] = useState('PLC Kontrol Ünitesi');
  const [cMarka, setCMarka] = useState('');
  const [cModel, setCModel] = useState('');
  const [cSeriNo, setCSeriNo] = useState('');
  const [cSatinAlma, setCSatinAlma] = useState('2025-05-01');
  const [cGarantiBitis, setCGarantiBitis] = useState('2027-05-01');

  // Form 3: Parca state
  const [pKodu, setPKodu] = useState('');
  const [pAdi, setPAdi] = useState('');
  const [pKategori, setPKategori] = useState('Güç Elektroniği');
  const [pStok, setPStok] = useState('5');
  const [pKritik, setPKritik] = useState('3');
  const [pFiyat, setPFiyat] = useState('450');
  const [pTedarikci, setPTedarikci] = useState('Kayseri Otomasyon Market');

  const selectedPartObj = parcaId ? db.parcalar.find((p) => p.Parca_ID === Number(parcaId)) : null;
  const calculatedPartCost = selectedPartObj ? selectedPartObj.Birim_Fiyat * parcaAdedi : 0;
  const calculatedTotalCost = (Number(iscilikUcreti) || 0) + calculatedPartCost;

  const handleBakimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddBakim({
      Cihaz_ID: cihazId,
      Teknisyen_ID: teknisyenId,
      Parca_ID: parcaId ? Number(parcaId) : null,
      Parca_Adedi: parcaId ? parcaAdedi : 0,
      Gelis_Tarihi: gelisTarihi,
      Tamamlanma_Tarihi: tamamlanmaTarihi ? tamamlanmaTarihi : null,
      Ariza_Tanimi: arizaTanimi.trim(),
      Yapilan_Islem: yapilanIslem.trim(),
      Iscilik_Ucreti: Number(iscilikUcreti),
      Durum: durum,
    });
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setArizaTanimi('');
      setYapilanIslem('');
      setParcaId('');
      setParcaAdedi(0);
      setActiveTable('Bakim_Kayitlari');
    }
  };

  const handleMusteriSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddMusteri({
      Ad_Soyad: mAdSoyad.trim(),
      Firma_Adi: mFirma.trim() ? mFirma.trim() : null,
      Telefon: mTelefon.trim(),
      Eposta: mEposta.trim(),
      Ilce: mIlce,
      Adres: mAdres.trim(),
      Kayit_Tarihi: '2026-12-01',
    });
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setMAdSoyad('');
      setMFirma('');
      setMTelefon('');
      setMEposta('');
      setMAdres('');
      setActiveTable('Musteriler');
    }
  };

  const handleCihazSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddCihaz({
      Musteri_ID: cMusteriId,
      Cihaz_Turu: cTuru.trim(),
      Marka: cMarka.trim(),
      Model: cModel.trim(),
      Seri_No: cSeriNo.trim(),
      Satin_Alma_Tarihi: cSatinAlma,
      Garanti_Bitis: cGarantiBitis,
    });
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setCMarka('');
      setCModel('');
      setCSeriNo('');
      setActiveTable('Cihazlar');
    }
  };

  const handleParcaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddParca({
      Parca_Kodu: pKodu.trim(),
      Parca_Adi: pAdi.trim(),
      Kategori: pKategori.trim(),
      Stok_Miktari: Number(pStok),
      Kritik_Stok: Number(pKritik),
      Birim_Fiyat: Number(pFiyat),
      Tedarikci: pTedarikci.trim(),
    });
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setPKodu('');
      setPAdi('');
      setActiveTable('Parcalar');
    }
  };

  const partMap = new Map(db.parcalar.map((p) => [p.Parca_ID, p]));
  const cihazMap = new Map(db.cihazlar.map((c) => [c.Cihaz_ID, c]));
  const musteriMap = new Map(db.musteriler.map((m) => [m.Musteri_ID, m]));
  const teknisyenMap = new Map(db.teknisyenler.map((t) => [t.Teknisyen_ID, t]));

  const q = searchTerm.trim().toLowerCase();

  return (
    <div className="space-y-6">
      {/* OpenOffice Base Form Simulator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              OpenOffice Base Veri Giriş Formları (Canlı Simülatör)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Eklediğiniz kayıtlar HSQLDB CHECK doğrulamalarından geçer ve SQL Sorgu Laboratuvarı ile Raporları anlık günceller.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setActiveForm('bakim');
                setFeedback(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeForm === 'bakim'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Servis Kabul Formu
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveForm('musteri_cihaz');
                setFeedback(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeForm === 'musteri_cihaz'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Müşteri &amp; Cihaz
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveForm('parca');
                setFeedback(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeForm === 'parca'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Parça Stok Girişi
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="alert"
            className={`mt-4 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-xs font-medium ${
              feedback.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Active Form Body */}
        {activeForm === 'bakim' && (
          <form onSubmit={handleBakimSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Cihaz (Liste Kutusu · Cihaz_ID)
              </label>
              <select
                value={cihazId}
                onChange={(e) => setCihazId(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {db.cihazlar.map((c) => {
                  const m = musteriMap.get(c.Musteri_ID);
                  return (
                    <option key={c.Cihaz_ID} value={c.Cihaz_ID}>
                      {c.Marka} {c.Model} ({c.Seri_No}) — {m?.Ad_Soyad}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Teknisyen (Aktif Personel · Teknisyen_ID)
              </label>
              <select
                value={teknisyenId}
                onChange={(e) => setTeknisyenId(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {db.teknisyenler
                  .filter((t) => t.Aktif_Durum)
                  .map((t) => (
                    <option key={t.Teknisyen_ID} value={t.Teknisyen_ID}>
                      {t.Ad_Soyad} — {t.Uzmanlik_Alani}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                İşlem Durumu (Doğrulama Listesi)
              </label>
              <select
                value={durum}
                onChange={(e) => setDurum(e.target.value as BakimDurumu)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {BAKIM_DURUMLARI.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Değişen Yedek Parça (Parca_ID · İsteğe Bağlı)
              </label>
              <select
                value={parcaId}
                onChange={(e) => {
                  const val = e.target.value;
                  setParcaId(val);
                  setParcaAdedi(val ? 1 : 0);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="">Parça Değişimi Yok (Sadece İşçilik / Yazılım)</option>
                {db.parcalar.map((p) => (
                  <option key={p.Parca_ID} value={p.Parca_ID}>
                    {p.Parca_Kodu} · {p.Parca_Adi} (Stok: {p.Stok_Miktari} ·{' '}
                    {formatCurrencyTRY(p.Birim_Fiyat)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Kullanılan Parça Adedi
              </label>
              <input
                type="number"
                min={parcaId ? 1 : 0}
                disabled={!parcaId}
                value={parcaAdedi}
                onChange={(e) => setParcaAdedi(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 disabled:bg-slate-50 disabled:text-slate-400 focus:border-blue-700 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                İşçilik Ücreti (₺)
              </label>
              <input
                type="number"
                step="50"
                min="0"
                value={iscilikUcreti}
                onChange={(e) => setIscilikUcreti(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Geliş Tarihi</label>
              <input
                type="date"
                required
                value={gelisTarihi}
                onChange={(e) => setGelisTarihi(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Tamamlanma Tarihi (Opsiyonel)
              </label>
              <input
                type="date"
                value={tamamlanmaTarihi}
                onChange={(e) => setTamamlanmaTarihi(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none tabular-nums"
              />
            </div>

            <div className="flex flex-col justify-end">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <span className="block text-[11px] text-slate-500">Hesaplanan Servis Tutarı</span>
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {formatCurrencyTRY(calculatedTotalCost)}
                </span>
              </div>
            </div>

            <div className="md:col-span-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Arıza Tanımı &amp; Müşteri Şikayeti
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Giriş besleme katında sigorta atması ve E04 hata kodu"
                  value={arizaTanimi}
                  onChange={(e) => setArizaTanimi(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Yapılan Teknik İşlem &amp; Test Notu
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Güç katı ölçüldü, parça değişimi sonrası yük testi yapıldı"
                  value={yapilanIslem}
                  onChange={(e) => setYapilanIslem(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-3 flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Bakım Kaydını Ekle</span>
              </button>
            </div>
          </form>
        )}

        {activeForm === 'musteri_cihaz' && (
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Master: Musteri */}
            <form
              onSubmit={handleMusteriSubmit}
              className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                1. Yeni Müşteri Kaydı (Ana Form)
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Ad Soyad</label>
                  <input
                    type="text"
                    required
                    value={mAdSoyad}
                    onChange={(e) => setMAdSoyad(e.target.value)}
                    placeholder="Örn: Mehmet Kılıç"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Firma Adı (Opsiyonel)
                  </label>
                  <input
                    type="text"
                    value={mFirma}
                    onChange={(e) => setMFirma(e.target.value)}
                    placeholder="Örn: Kayseri Kalıp Sanayi"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Telefon (UNIQUE)
                  </label>
                  <input
                    type="text"
                    required
                    value={mTelefon}
                    onChange={(e) => setMTelefon(e.target.value)}
                    placeholder="05320003838"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">E-posta</label>
                  <input
                    type="email"
                    required
                    value={mEposta}
                    onChange={(e) => setMEposta(e.target.value)}
                    placeholder="mehmet@firma.com.tr"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">İlçe / Bölge</label>
                  <select
                    value={mIlce}
                    onChange={(e) => setMIlce(e.target.value as Musteri['Ilce'])}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  >
                    {KAYSERI_ILCELER.map((ilce) => (
                      <option key={ilce} value={ilce}>
                        {ilce}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Adres</label>
                  <input
                    type="text"
                    required
                    value={mAdres}
                    onChange={(e) => setMAdres(e.target.value)}
                    placeholder="Organize Sanayi / Kayseri"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Müşteri Kaydet</span>
                </button>
              </div>
            </form>

            {/* Subform: Cihaz */}
            <form
              onSubmit={handleCihazSubmit}
              className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                2. Müşteriye Cihaz Tanımla (Alt Form)
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Bağlı Müşteri (Musteri_ID)
                  </label>
                  <select
                    value={cMusteriId}
                    onChange={(e) => setCMusteriId(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  >
                    {db.musteriler.map((m) => (
                      <option key={m.Musteri_ID} value={m.Musteri_ID}>
                        {m.Ad_Soyad} {m.Firma_Adi ? `(${m.Firma_Adi})` : ''} — {m.Ilce}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Cihaz Türü</label>
                  <input
                    type="text"
                    required
                    value={cTuru}
                    onChange={(e) => setCTuru(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Marka</label>
                  <input
                    type="text"
                    required
                    value={cMarka}
                    onChange={(e) => setCMarka(e.target.value)}
                    placeholder="Örn: Siemens, Delta, Schneider"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Model</label>
                  <input
                    type="text"
                    required
                    value={cModel}
                    onChange={(e) => setCModel(e.target.value)}
                    placeholder="Örn: S7-1500 CPU 1511"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Seri No (UNIQUE)
                  </label>
                  <input
                    type="text"
                    required
                    value={cSeriNo}
                    onChange={(e) => setCSeriNo(e.target.value)}
                    placeholder="SN-SIE-1511-0099"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Satın Alma Tarihi
                  </label>
                  <input
                    type="date"
                    required
                    value={cSatinAlma}
                    onChange={(e) => setCSatinAlma(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Garanti Bitiş</label>
                  <input
                    type="date"
                    required
                    value={cGarantiBitis}
                    onChange={(e) => setCGarantiBitis(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Cihazı Ekle</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {activeForm === 'parca' && (
          <form onSubmit={handleParcaSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Parça Kodu (UNIQUE)
              </label>
              <input
                type="text"
                required
                value={pKodu}
                onChange={(e) => setPKodu(e.target.value)}
                placeholder="PRC-SSR-025"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Parça Adı</label>
              <input
                type="text"
                required
                value={pAdi}
                onChange={(e) => setPAdi(e.target.value)}
                placeholder="Örn: Fotek 25A Solid State Röle (SSR)"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Kategori</label>
              <input
                type="text"
                required
                value={pKategori}
                onChange={(e) => setPKategori(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Stok Miktarı</label>
              <input
                type="number"
                min="0"
                required
                value={pStok}
                onChange={(e) => setPStok(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Kritik Stok Eşiği</label>
              <input
                type="number"
                min="0"
                required
                value={pKritik}
                onChange={(e) => setPKritik(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Birim Fiyat (₺)</label>
              <input
                type="number"
                min="1"
                step="10"
                required
                value={pFiyat}
                onChange={(e) => setPFiyat(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Tedarikçi</label>
              <input
                type="text"
                required
                value={pTedarikci}
                onChange={(e) => setPTedarikci(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div className="md:col-span-4 flex justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Parça Kartını Kaydet</span>
              </button>
            </div>
          </form>
        )}

        {/* OpenOffice Base Form Control Specifications */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="text-xs font-semibold text-slate-900">
            OpenOffice Base Form Tasarım Özellikleri (Sihirbaz &amp; Liste Kutusu SQL Bağlantıları)
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {FORM_BLUEPRINTS.map((bp) => (
              <div
                key={bp.formName}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-xs"
              >
                <div className="font-mono font-semibold text-blue-700">{bp.formName}</div>
                <div className="mt-0.5 font-medium text-slate-900">{bp.title}</div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Ana Tablo: {bp.mainTable} · Bağ: {bp.linkFields}
                </div>
                <ul className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-slate-600">
                  {bp.controls.map((ctrl) => (
                    <li key={ctrl}>• {ctrl}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Relational Table Explorer */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['Bakim_Kayitlari', `Bakım Kayıtları (${db.bakimKayitlari.length})`],
                ['Cihazlar', `Cihazlar (${db.cihazlar.length})`],
                ['Musteriler', `Müşteriler (${db.musteriler.length})`],
                ['Parcalar', `Parçalar (${db.parcalar.length})`],
                ['Teknisyenler', `Teknisyenler (${db.teknisyenler.length})`],
              ] as [TableName, string][]
            ).map(([tName, label]) => (
              <button
                key={tName}
                type="button"
                onClick={() => setActiveTable(tName)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTable === tName
                    ? 'bg-blue-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tabloda ara..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onResetData();
                setFeedback({ type: 'success', text: 'Örnek Kayseri veritabanı başlangıç durumuna sıfırlandı.' });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              title="Varsayılan verilere dön"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Sıfırla</span>
            </button>
          </div>
        </div>

        {/* High-density Table Render */}
        <div className="mt-4 overflow-x-auto">
          {activeTable === 'Bakim_Kayitlari' && (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-semibold">Fiş #</th>
                  <th className="px-3 py-2.5 font-semibold">Cihaz &amp; Müşteri</th>
                  <th className="px-3 py-2.5 font-semibold">Teknisyen</th>
                  <th className="px-3 py-2.5 font-semibold">Parça &amp; Adet</th>
                  <th className="px-3 py-2.5 font-semibold">Geliş / Bitiş</th>
                  <th className="px-3 py-2.5 font-semibold">Durum</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Toplam Tutar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.bakimKayitlari
                  .filter((b) => {
                    if (!q) return true;
                    const c = cihazMap.get(b.Cihaz_ID);
                    const m = c ? musteriMap.get(c.Musteri_ID) : undefined;
                    const t = teknisyenMap.get(b.Teknisyen_ID);
                    return [b.Ariza_Tanimi, b.Durum, c?.Marka, c?.Model, m?.Ad_Soyad, t?.Ad_Soyad]
                      .filter(Boolean)
                      .some((v) => String(v).toLowerCase().includes(q));
                  })
                  .map((b) => {
                    const c = cihazMap.get(b.Cihaz_ID);
                    const m = c ? musteriMap.get(c.Musteri_ID) : undefined;
                    const t = teknisyenMap.get(b.Teknisyen_ID);
                    const p = b.Parca_ID ? partMap.get(b.Parca_ID) : undefined;
                    const total = b.Iscilik_Ucreti + (p ? p.Birim_Fiyat * b.Parca_Adedi : 0);
                    return (
                      <tr key={b.Bakim_ID} className="hover:bg-slate-50/80">
                        <td className="px-3 py-2.5 font-mono font-semibold text-slate-900 tabular-nums">
                          #{b.Bakim_ID}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-slate-900">
                            {c?.Marka} {c?.Model}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {m?.Ad_Soyad} {m?.Firma_Adi ? `· ${m.Firma_Adi}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                          {t?.Ad_Soyad}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">
                          {p ? `${p.Parca_Kodu} (${b.Parca_Adedi} ad.)` : 'Sadece İşçilik'}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap tabular-nums">
                          {formatDateTR(b.Gelis_Tarihi)} / {formatDateTR(b.Tamamlanma_Tarihi)}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium border ${
                              b.Durum === 'Teslim Edildi' || b.Durum === 'Tamamlandı'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : b.Durum === 'Parça Bekliyor'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {b.Durum}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                          {formatCurrencyTRY(total)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {activeTable === 'Cihazlar' && (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-semibold">ID</th>
                  <th className="px-3 py-2.5 font-semibold">Müşteri</th>
                  <th className="px-3 py-2.5 font-semibold">Cihaz Türü</th>
                  <th className="px-3 py-2.5 font-semibold">Marka &amp; Model</th>
                  <th className="px-3 py-2.5 font-semibold">Seri No</th>
                  <th className="px-3 py-2.5 font-semibold">Satın Alma</th>
                  <th className="px-3 py-2.5 font-semibold">Garanti Bitiş</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.cihazlar
                  .filter((c) => {
                    if (!q) return true;
                    const m = musteriMap.get(c.Musteri_ID);
                    return [c.Cihaz_Turu, c.Marka, c.Model, c.Seri_No, m?.Ad_Soyad]
                      .filter(Boolean)
                      .some((v) => String(v).toLowerCase().includes(q));
                  })
                  .map((c) => {
                    const m = musteriMap.get(c.Musteri_ID);
                    return (
                      <tr key={c.Cihaz_ID} className="hover:bg-slate-50/80">
                        <td className="px-3 py-2.5 font-mono font-semibold tabular-nums">
                          {c.Cihaz_ID}
                        </td>
                        <td className="px-3 py-2.5 text-slate-900">
                          {m?.Ad_Soyad} {m?.Firma_Adi ? `(${m.Firma_Adi})` : ''}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">{c.Cihaz_Turu}</td>
                        <td className="px-3 py-2.5 font-medium text-slate-900">
                          {c.Marka} {c.Model}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-700">{c.Seri_No}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-600 tabular-nums">
                          {formatDateTR(c.Satin_Alma_Tarihi)}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-900 tabular-nums">
                          {formatDateTR(c.Garanti_Bitis)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {activeTable === 'Musteriler' && (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-semibold">ID</th>
                  <th className="px-3 py-2.5 font-semibold">Ad Soyad</th>
                  <th className="px-3 py-2.5 font-semibold">Firma</th>
                  <th className="px-3 py-2.5 font-semibold">Telefon</th>
                  <th className="px-3 py-2.5 font-semibold">İlçe / Bölge</th>
                  <th className="px-3 py-2.5 font-semibold">Kayıt Tarihi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.musteriler
                  .filter((m) =>
                    !q
                      ? true
                      : [m.Ad_Soyad, m.Firma_Adi, m.Telefon, m.Ilce, m.Eposta]
                          .filter(Boolean)
                          .some((v) => String(v).toLowerCase().includes(q))
                  )
                  .map((m) => (
                    <tr key={m.Musteri_ID} className="hover:bg-slate-50/80">
                      <td className="px-3 py-2.5 font-mono font-semibold tabular-nums">
                        {m.Musteri_ID}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">{m.Ad_Soyad}</td>
                      <td className="px-3 py-2.5 text-slate-700">{m.Firma_Adi ?? 'Bireysel'}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-700 tabular-nums">
                        {m.Telefon}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{m.Ilce}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-600 tabular-nums">
                        {formatDateTR(m.Kayit_Tarihi)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {activeTable === 'Parcalar' && (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-semibold">Kod</th>
                  <th className="px-3 py-2.5 font-semibold">Parça Adı</th>
                  <th className="px-3 py-2.5 font-semibold">Kategori</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Stok</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Kritik</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Birim Fiyat</th>
                  <th className="px-3 py-2.5 font-semibold">Tedarikçi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.parcalar
                  .filter((p) =>
                    !q
                      ? true
                      : [p.Parca_Kodu, p.Parca_Adi, p.Kategori, p.Tedarikci]
                          .some((v) => v.toLowerCase().includes(q))
                  )
                  .map((p) => {
                    const isCritical = p.Stok_Miktari <= p.Kritik_Stok;
                    return (
                      <tr key={p.Parca_ID} className="hover:bg-slate-50/80">
                        <td className="px-3 py-2.5 font-mono font-semibold text-slate-900">
                          {p.Parca_Kodu}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-slate-900">{p.Parca_Adi}</td>
                        <td className="px-3 py-2.5 text-slate-600">{p.Kategori}</td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${
                            isCritical ? 'text-amber-700' : 'text-slate-900'
                          }`}
                        >
                          {p.Stok_Miktari}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-500 tabular-nums">
                          {p.Kritik_Stok}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                          {formatCurrencyTRY(p.Birim_Fiyat)}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{p.Tedarikci}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {activeTable === 'Teknisyenler' && (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-semibold">ID</th>
                  <th className="px-3 py-2.5 font-semibold">Ad Soyad</th>
                  <th className="px-3 py-2.5 font-semibold">Uzmanlık Alanı</th>
                  <th className="px-3 py-2.5 font-semibold">Telefon</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Saatlik Ücret</th>
                  <th className="px-3 py-2.5 font-semibold">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.teknisyenler
                  .filter((t) =>
                    !q
                      ? true
                      : [t.Ad_Soyad, t.Uzmanlik_Alani, t.Telefon]
                          .some((v) => v.toLowerCase().includes(q))
                  )
                  .map((t) => (
                    <tr key={t.Teknisyen_ID} className="hover:bg-slate-50/80">
                      <td className="px-3 py-2.5 font-mono font-semibold tabular-nums">
                        {t.Teknisyen_ID}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">{t.Ad_Soyad}</td>
                      <td className="px-3 py-2.5 text-slate-700">{t.Uzmanlik_Alani}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-700 tabular-nums">
                        {t.Telefon}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-900 tabular-nums">
                        {formatCurrencyTRY(t.Saatlik_Ucret)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium border ${
                            t.Aktif_Durum
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {t.Aktif_Durum ? 'Aktif' : 'Pasif'}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
