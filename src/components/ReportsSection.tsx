import React, { useState } from 'react';
import { Printer } from 'lucide-react';
import { DatabaseState } from '../types/database';
import { SQL_QUERIES } from '../data/queriesAndDocs';
import { formatCurrencyTRY, formatDateTR } from '../utils/exportUtils';

interface ReportsSectionProps {
  db: DatabaseState;
}

type ReportType = 'aylik' | 'cihaz_karne' | 'stok_teknisyen';

export const ReportsSection: React.FC<ReportsSectionProps> = ({ db }) => {
  const [activeReport, setActiveReport] = useState<ReportType>('aylik');

  const partMap = new Map(db.parcalar.map((p) => [p.Parca_ID, p]));
  const musteriMap = new Map(db.musteriler.map((m) => [m.Musteri_ID, m]));
  const teknisyenMap = new Map(db.teknisyenler.map((t) => [t.Teknisyen_ID, t]));

  const aylikData = SQL_QUERIES[0].evaluate(db);
  const teknisyenData = SQL_QUERIES[3].evaluate(db);
  const stokData = SQL_QUERIES[4].evaluate(db);

  const grandLabor = aylikData.reduce((s, r) => s + Number(r.Toplam_Iscilik), 0);
  const grandParts = aylikData.reduce((s, r) => s + Number(r.Toplam_Parca_Maliyeti), 0);
  const grandTotal = grandLabor + grandParts;

  return (
    <div className="space-y-6">
      {/* Report Controls Bar (hidden on print) */}
      <section className="no-print flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Yönetim Raporları (OpenOffice Report Builder)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            LinkedIn sunumu ve atölye yönetimi için gruplanmış, alt toplamlı yazdırılabilir rapor önizlemeleri.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveReport('aylik')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeReport === 'aylik'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Aylık Maliyet
            </button>
            <button
              type="button"
              onClick={() => setActiveReport('cihaz_karne')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeReport === 'cihaz_karne'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cihaz Karnesi
            </button>
            <button
              type="button"
              onClick={() => setActiveReport('stok_teknisyen')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeReport === 'stok_teknisyen'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stok &amp; Teknisyen
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Yazdır / PDF</span>
          </button>
        </div>
      </section>

      {/* Printable Report Sheet */}
      <article className="rounded-xl border border-slate-200 bg-white p-8">
        {/* Report Header */}
        <div className="flex flex-col gap-3 border-b border-slate-300 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-blue-700">
              KAYSERİ TEKNİK SERVİS VE OTOMASYON ATÖLYESİ
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
              {activeReport === 'aylik' && 'R_01 · Aylık Bakım Maliyeti ve Ciro Özeti'}
              {activeReport === 'cihaz_karne' && 'R_02 · Cihaz Servis Karnesi ve Garanti Dökümü'}
              {activeReport === 'stok_teknisyen' && 'R_03 · Kritik Yedek Parça ve Teknisyen Raporu'}
            </h3>
          </div>
          <div className="text-left text-xs text-slate-500 sm:text-right">
            <div>Hazırlayan: Enes Öztürk</div>
            <div className="font-mono">Rapor Tarihi: 01.12.2026</div>
          </div>
        </div>

        {/* Report 1: Monthly Cost & Revenue */}
        {activeReport === 'aylik' && (
          <div className="mt-6 space-y-6">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-300 text-slate-700">
                    <th className="py-2.5 pr-4 font-semibold">Dönem</th>
                    <th className="py-2.5 px-4 text-right font-semibold">İşlem Sayısı</th>
                    <th className="py-2.5 px-4 text-right font-semibold">İşçilik Geliri</th>
                    <th className="py-2.5 px-4 text-right font-semibold">Parça Maliyeti</th>
                    <th className="py-2.5 pl-4 text-right font-semibold">Dönem Toplamı</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {aylikData.map((row) => (
                    <tr key={String(row.Donem)}>
                      <td className="py-3 pr-4 font-medium text-slate-900">{String(row.Donem)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {String(row.Islem_Sayisi)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatCurrencyTRY(Number(row.Toplam_Iscilik))}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatCurrencyTRY(Number(row.Toplam_Parca_Maliyeti))}
                      </td>
                      <td className="py-3 pl-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrencyTRY(Number(row.Genel_Toplam))}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-900 bg-slate-50 font-semibold text-slate-900">
                    <td className="py-3 pr-4">GENEL TOPLAM</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {db.bakimKayitlari.length}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatCurrencyTRY(grandLabor)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatCurrencyTRY(grandParts)}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono text-blue-700 tabular-nums">
                      {formatCurrencyTRY(grandTotal)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">OpenOffice Report Builder Yapısı:</span>{' '}
              Veri Kaynağı: <code className="font-mono text-slate-800">Q_Aylik_Bakim_Maliyeti</code> ·
              Rapor Altbilgisi Formülü:{' '}
              <code className="font-mono text-slate-800">SUM([Genel_Toplam])</code> · Sayfa Yönü: Dikey A4.
            </div>
          </div>
        )}

        {/* Report 2: Device Service History Card */}
        {activeReport === 'cihaz_karne' && (
          <div className="mt-6 space-y-6">
            {db.cihazlar.map((c) => {
              const m = musteriMap.get(c.Musteri_ID);
              const logs = db.bakimKayitlari.filter((b) => b.Cihaz_ID === c.Cihaz_ID);
              const deviceTotal = logs.reduce((sum, b) => {
                const pCost =
                  b.Parca_ID !== null
                    ? b.Parca_Adedi * (partMap.get(b.Parca_ID)?.Birim_Fiyat ?? 0)
                    : 0;
                return sum + b.Iscilik_Ucreti + pCost;
              }, 0);

              return (
                <div key={c.Cihaz_ID} className="border-b border-slate-200 pb-5 last:border-b-0">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {c.Marka} {c.Model} · <span className="font-mono text-xs">{c.Seri_No}</span>
                      </div>
                      <div className="text-xs text-slate-600">
                        Müşteri: {m?.Ad_Soyad} {m?.Firma_Adi ? `(${m.Firma_Adi})` : ''} · Bölge:{' '}
                        {m?.Ilce} · Garanti Bitiş: {formatDateTR(c.Garanti_Bitis)}
                      </div>
                    </div>
                    <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                      {logs.length} İşlem · Toplam {formatCurrencyTRY(deviceTotal)}
                      {logs.length >= 2 && (
                        <span className="ml-2 text-amber-700">· Tekrarlayan Arıza</span>
                      )}
                    </div>
                  </div>

                  {logs.length > 0 && (
                    <table className="mt-3 w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-1.5 pr-3 font-medium">Geliş</th>
                          <th className="py-1.5 px-3 font-medium">Teknisyen</th>
                          <th className="py-1.5 px-3 font-medium">Arıza ve Müdahale</th>
                          <th className="py-1.5 px-3 font-medium">Durum</th>
                          <th className="py-1.5 pl-3 text-right font-medium">Maliyet</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {logs.map((l) => {
                          const t = teknisyenMap.get(l.Teknisyen_ID);
                          const p = l.Parca_ID ? partMap.get(l.Parca_ID) : undefined;
                          const cost = l.Iscilik_Ucreti + (p ? p.Birim_Fiyat * l.Parca_Adedi : 0);
                          return (
                            <tr key={l.Bakim_ID}>
                              <td className="py-2 pr-3 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                                {formatDateTR(l.Gelis_Tarihi)}
                              </td>
                              <td className="py-2 px-3 text-slate-800 whitespace-nowrap">
                                {t?.Ad_Soyad}
                              </td>
                              <td className="py-2 px-3 text-slate-700">
                                <span className="font-medium text-slate-900">{l.Ariza_Tanimi}</span>{' '}
                                — {l.Yapilan_Islem}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap text-slate-700">
                                {l.Durum}
                              </td>
                              <td className="py-2 pl-3 text-right font-mono font-medium text-slate-900 whitespace-nowrap tabular-nums">
                                {formatCurrencyTRY(cost)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Report 3: Critical Stock & Technician Summary */}
        {activeReport === 'stok_teknisyen' && (
          <div className="mt-6 space-y-8">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                1. Yedek Parça Envanter ve Sipariş İhtiyaç Listesi
              </h4>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-300 text-slate-700">
                      <th className="py-2 pr-3 font-semibold">Stok Kodu</th>
                      <th className="py-2 px-3 font-semibold">Parça Adı</th>
                      <th className="py-2 px-3 text-right font-semibold">Mevcut</th>
                      <th className="py-2 px-3 text-right font-semibold">Kritik Eşik</th>
                      <th className="py-2 px-3 text-right font-semibold">Kullanılan</th>
                      <th className="py-2 pl-3 font-semibold">Aksiyon</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {stokData.map((row) => (
                      <tr key={String(row.Parca_Kodu)}>
                        <td className="py-2.5 pr-3 font-mono font-medium text-slate-900">
                          {String(row.Parca_Kodu)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800">{String(row.Parca_Adi)}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {String(row.Stok_Miktari)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {String(row.Kritik_Stok)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {String(row.Toplam_Kullanilan)}
                        </td>
                        <td
                          className={`py-2.5 pl-3 font-medium ${
                            String(row.Stok_Durumu).startsWith('KRİTİK')
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {String(row.Stok_Durumu)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                2. Teknisyen Görevlendirme ve İşçilik Özeti
              </h4>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-300 text-slate-700">
                      <th className="py-2 pr-3 font-semibold">Teknisyen</th>
                      <th className="py-2 px-3 font-semibold">Uzmanlık</th>
                      <th className="py-2 px-3 text-right font-semibold">Toplam İş</th>
                      <th className="py-2 px-3 text-right font-semibold">Tamamlanan</th>
                      <th className="py-2 px-3 text-right font-semibold">Ort. Çözüm</th>
                      <th className="py-2 pl-3 text-right font-semibold">İşçilik Cirosu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {teknisyenData.map((row) => (
                      <tr key={String(row.Teknisyen)}>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">
                          {String(row.Teknisyen)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{String(row.Uzmanlik_Alani)}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {String(row.Toplam_Is)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {String(row.Tamamlanan)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {String(row.Ort_Cozum_Gun)}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrencyTRY(Number(row.Iscilik_Cirosu))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </article>
    </div>
  );
};
