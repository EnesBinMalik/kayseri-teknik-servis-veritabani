import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { ActiveSection, DatabaseState } from '../types/database';
import { BASE_BUILD_STEPS } from '../data/queriesAndDocs';
import { formatCurrencyTRY } from '../utils/exportUtils';

interface OverviewSectionProps {
  db: DatabaseState;
  onNavigate: (section: ActiveSection) => void;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({ db, onNavigate }) => {
  const partMap = new Map(db.parcalar.map((p) => [p.Parca_ID, p]));
  const totalRevenue = db.bakimKayitlari.reduce((sum, b) => {
    const pCost =
      b.Parca_ID !== null ? b.Parca_Adedi * (partMap.get(b.Parca_ID)?.Birim_Fiyat ?? 0) : 0;
    return sum + b.Iscilik_Ucreti + pCost;
  }, 0);

  const criticalPartsCount = db.parcalar.filter(
    (p) => p.Stok_Miktari <= p.Kritik_Stok
  ).length;

  const activeJobsCount = db.bakimKayitlari.filter(
    (b) => b.Durum !== 'Tamamlandı' && b.Durum !== 'Teslim Edildi'
  ).length;

  return (
    <div className="space-y-8">
      {/* Hero Summary Band */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Apache OpenOffice Base (.odb)</span>
              <span aria-hidden="true">·</span>
              <span>HSQLDB 1.8 İlişkisel Motor</span>
              <span aria-hidden="true">·</span>
              <span>3NF Veri Modeli</span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 md:text-3xl [text-wrap:balance]">
              Kayseri Teknik Servis ve Bakım Kayıt Veritabanı
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 md:text-base">
              Kayseri Organize Sanayi Bölgesi ve ilçe genelindeki işletmelere hizmet veren bir
              otomasyon ve elektronik teknik servis atölyesinin cihaz kabul, parça stok takibi,
              garanti denetimi ve teknisyen iş emirlerini yönetmek üzere sıfırdan tasarlanmış
              ilişkisel veritabanı mimarisi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('schema')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
            >
              <span>Şemayı İncele</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('queries')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
            >
              <span>SQL Sorgularını Çalıştır</span>
            </button>
          </div>
        </div>

        {/* Clean 4-column live KPI strip */}
        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">Kayıtlı Müşteri / Cihaz</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {db.musteriler.length} / {db.cihazlar.length}
            </p>
            <p className="text-xs text-slate-500">Kayseri geneli 6 bölge</p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">Bakım Kaydı / Açık İş</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {db.bakimKayitlari.length} / {activeJobsCount}
            </p>
            <p className="text-xs text-slate-500">Aktif atölye iş emirleri</p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">Kritik Stoktaki Parçalar</p>
            <p className="font-mono text-2xl font-semibold text-amber-700 tabular-nums">
              {criticalPartsCount} kalem
            </p>
            <p className="text-xs text-slate-500">Toplam {db.parcalar.length} stok kartı içinde</p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">Toplam Servis Cirosu</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {formatCurrencyTRY(totalRevenue)}
            </p>
            <p className="text-xs text-slate-500">İşçilik ve değişen parça dahil</p>
          </div>
        </div>
      </section>

      {/* Designer Profile & Domain Synthesis */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-1">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Tasarımcı Profili ve Disiplin Sentezi
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Bu çalışma, <strong className="font-semibold text-slate-900">Enes Öztürk</strong> için
            üç farklı disiplinin pratik bir teknik servis probleminde birleşimini göstermek amacıyla
            yapılandırılmıştır:
          </p>
          <ul className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-700">
            <li>
              <span className="font-semibold text-slate-900">Hürriyet MTAL · Endüstriyel Otomasyon:</span>{' '}
              PLC, sürücü (VFD), HMI panel ve güç elektroniği arıza senaryolarının sahaya uygun modellenmesi.
            </li>
            <li>
              <span className="font-semibold text-slate-900">Nuh Naci Yazgan Üni. · Bilgisayar Programcılığı:</span>{' '}
              3NF normalizasyon, PK/FK referans bütünlüğü, CHECK kısıtlamaları ve analitik SQL sorguları.
            </li>
            <li>
              <span className="font-semibold text-slate-900">Anadolu Üni. · Görsel İletişim Tasarımı:</span>{' '}
              LinkedIn portföy sunumuna uygun hiyerarşik form, rapor ve ER diyagramı düzeni.
            </li>
          </ul>
        </div>

        {/* Step-by-step OpenOffice Base Construction Roadmap */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Adım Adım OpenOffice Base (.odb) Kurulum Planı
            </h2>
            <span className="text-xs text-slate-500">6 Uygulama Aşaması</span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {BASE_BUILD_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex gap-3 rounded-lg border border-slate-200/80 bg-slate-50/50 p-4"
              >
                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums shrink-0 pt-0.5">
                  {item.step}.
                </span>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-600">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                Doğal dilde soru sorarak canlı SQL üretmek veya cihaz arıza teşhisi almak için{' '}
                <strong className="font-medium text-slate-900">Yapay Zeka Sorgulama</strong> ve{' '}
                <strong className="font-medium text-slate-900">AI Teşhis &amp; Diyagramlar</strong> modüllerini kullanabilirsiniz.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ai-query')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Yapay Zeka Sorgulamaya Git →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
