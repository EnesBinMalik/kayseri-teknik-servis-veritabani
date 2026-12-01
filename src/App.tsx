/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Download, Menu } from 'lucide-react';
import {
  ActiveSection,
  BakimKaydi,
  Cihaz,
  DatabaseState,
  Musteri,
  Parca,
} from './types/database';
import { INITIAL_DATABASE_STATE } from './data/seedData';
import { downloadTextFile, generateFullHsqlScript } from './utils/exportUtils';
import { Sidebar } from './components/Sidebar';
import { OverviewSection } from './components/OverviewSection';
import { SchemaSection } from './components/SchemaSection';
import { FormsAndDataSection } from './components/FormsAndDataSection';
import { SqlLabSection } from './components/SqlLabSection';
import { ReportsSection } from './components/ReportsSection';
import { AiQuerySection } from './components/AiQuerySection';
import { AiDiagramsSection } from './components/AiDiagramsSection';

const STORAGE_KEY = 'kayseri_teknik_servis_db_v1';

const SECTION_TITLES: Record<ActiveSection, string> = {
  overview: 'Mimari & Kurulum Planı',
  schema: 'ER Diyagramı & İlişkisel Şema',
  forms: 'Veri Giriş Formları & Canlı Tablolar',
  queries: 'SQL Sorgu Laboratuvarı',
  reports: 'Yönetim Raporları',
  'ai-query': 'Yapay Zeka Doğal Dil Sorgulama',
  'ai-diagrams': 'AI Arıza Teşhisi & İnteraktif Diyagramlar',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [db, setDb] = useState<DatabaseState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as DatabaseState;
      }
    } catch {
      // ignore storage read errors
    }
    return INITIAL_DATABASE_STATE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore storage write errors
    }
  }, [db]);

  const handleAddBakim = (
    kayit: Omit<BakimKaydi, 'Bakim_ID'>
  ): { ok: boolean; message: string } => {
    if (!kayit.Ariza_Tanimi || !kayit.Yapilan_Islem) {
      return {
        ok: false,
        message: 'HSQLDB Kısıtlaması: Ariza_Tanimi ve Yapilan_Islem alanları boş bırakılamaz.',
      };
    }
    if (kayit.Iscilik_Ucreti < 0 || Number.isNaN(kayit.Iscilik_Ucreti)) {
      return {
        ok: false,
        message: 'CHK_Bakim_Iscilik ihlali: İşçilik ücreti 0 veya pozitif olmalıdır.',
      };
    }
    if (kayit.Tamamlanma_Tarihi && kayit.Tamamlanma_Tarihi < kayit.Gelis_Tarihi) {
      return {
        ok: false,
        message:
          'CHK_Bakim_Tarih ihlali: Tamamlanma tarihi geliş tarihinden önce olamaz.',
      };
    }
    if (kayit.Parca_ID !== null) {
      if (kayit.Parca_Adedi < 1) {
        return {
          ok: false,
          message:
            'CHK_Bakim_Parca_Adet ihlali: Parça seçildiğinde Parca_Adedi en az 1 olmalıdır.',
        };
      }
      const part = db.parcalar.find((p) => p.Parca_ID === kayit.Parca_ID);
      if (!part) {
        return {
          ok: false,
          message: 'FK_Bakim_Parca ihlali: Seçilen Parca_ID bulunamadı.',
        };
      }
      if (part.Stok_Miktari < kayit.Parca_Adedi) {
        return {
          ok: false,
          message: `Stok yetersiz: ${part.Parca_Kodu} için mevcut stok ${part.Stok_Miktari} adettir.`,
        };
      }
    }

    const nextId =
      db.bakimKayitlari.reduce((max, b) => Math.max(max, b.Bakim_ID), 0) + 1;

    setDb((prev) => ({
      ...prev,
      parcalar:
        kayit.Parca_ID !== null
          ? prev.parcalar.map((p) =>
              p.Parca_ID === kayit.Parca_ID
                ? { ...p, Stok_Miktari: p.Stok_Miktari - kayit.Parca_Adedi }
                : p
            )
          : prev.parcalar,
      bakimKayitlari: [...prev.bakimKayitlari, { ...kayit, Bakim_ID: nextId }],
    }));

    return {
      ok: true,
      message: `Bakım fişi #${nextId} kaydedildi${
        kayit.Parca_ID !== null ? ' ve kullanılan parça stoktan düşüldü' : ''
      }.`,
    };
  };

  const handleAddMusteri = (
    musteri: Omit<Musteri, 'Musteri_ID'>
  ): { ok: boolean; message: string } => {
    if (musteri.Ad_Soyad.length < 3) {
      return {
        ok: false,
        message: 'Doğrulama hatası: Müşteri ad soyad en az 3 karakter olmalıdır.',
      };
    }
    if (musteri.Telefon.replace(/\D/g, '').length < 10) {
      return {
        ok: false,
        message: 'Doğrulama hatası: Telefon numarası en az 10 hane olmalıdır.',
      };
    }
    if (db.musteriler.some((m) => m.Telefon === musteri.Telefon)) {
      return {
        ok: false,
        message: `UQ_Musteri_Telefon ihlali: ${musteri.Telefon} numarası zaten kayıtlı.`,
      };
    }
    if (!musteri.Eposta.includes('@') || !musteri.Eposta.includes('.')) {
      return {
        ok: false,
        message: 'CHK_Musteri_Eposta ihlali: Geçerli bir e-posta adresi giriniz.',
      };
    }

    const nextId =
      db.musteriler.reduce((max, m) => Math.max(max, m.Musteri_ID), 0) + 1;

    setDb((prev) => ({
      ...prev,
      musteriler: [...prev.musteriler, { ...musteri, Musteri_ID: nextId }],
    }));

    return { ok: true, message: `Müşteri #${nextId} (${musteri.Ad_Soyad}) eklendi.` };
  };

  const handleAddCihaz = (
    cihaz: Omit<Cihaz, 'Cihaz_ID'>
  ): { ok: boolean; message: string } => {
    if (db.cihazlar.some((c) => c.Seri_No.toLowerCase() === cihaz.Seri_No.toLowerCase())) {
      return {
        ok: false,
        message: `UQ_Cihaz_SeriNo ihlali: ${cihaz.Seri_No} seri numarası sistemde zaten mevcut.`,
      };
    }
    if (cihaz.Garanti_Bitis < cihaz.Satin_Alma_Tarihi) {
      return {
        ok: false,
        message:
          'CHK_Cihaz_Garanti_Tarih ihlali: Garanti bitiş tarihi satın alma tarihinden önce olamaz.',
      };
    }

    const nextId = db.cihazlar.reduce((max, c) => Math.max(max, c.Cihaz_ID), 0) + 1;
    setDb((prev) => ({
      ...prev,
      cihazlar: [...prev.cihazlar, { ...cihaz, Cihaz_ID: nextId }],
    }));

    return {
      ok: true,
      message: `Cihaz #${nextId} (${cihaz.Marka} ${cihaz.Model}) kaydedildi.`,
    };
  };

  const handleAddParca = (
    parca: Omit<Parca, 'Parca_ID'>
  ): { ok: boolean; message: string } => {
    if (db.parcalar.some((p) => p.Parca_Kodu.toLowerCase() === parca.Parca_Kodu.toLowerCase())) {
      return {
        ok: false,
        message: `UQ_Parca_Kodu ihlali: ${parca.Parca_Kodu} parça kodu zaten kayıtlı.`,
      };
    }
    if (parca.Stok_Miktari < 0 || parca.Kritik_Stok < 0) {
      return {
        ok: false,
        message: 'CHK_Parca_Stok ihlali: Stok ve kritik stok değerleri negatif olamaz.',
      };
    }
    if (parca.Birim_Fiyat <= 0) {
      return {
        ok: false,
        message: 'CHK_Parca_Fiyat ihlali: Birim fiyat sıfırdan büyük olmalıdır.',
      };
    }

    const nextId = db.parcalar.reduce((max, p) => Math.max(max, p.Parca_ID), 0) + 1;
    setDb((prev) => ({
      ...prev,
      parcalar: [...prev.parcalar, { ...parca, Parca_ID: nextId }],
    }));

    return { ok: true, message: `Parça kartı ${parca.Parca_Kodu} envantere eklendi.` };
  };

  const handleResetData = () => {
    setDb(INITIAL_DATABASE_STATE);
  };

  const handleQuickSqlDownload = () => {
    downloadTextFile(
      'Kayseri_Teknik_Servis_OpenOffice_Base.sql',
      generateFullHsqlScript(db),
      'text/sql;charset=utf-8'
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Single Primary Export CTA on Right */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Gezinme menüsünü aç"
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav aria-label="Sayfa yolu" className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap hidden sm:inline">
                OpenOffice Base (.odb)
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleQuickSqlDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>HSQLDB .SQL İndir</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="mx-auto w-full max-w-[1220px] flex-1 p-4 sm:p-8">
          {activeSection === 'overview' && (
            <OverviewSection db={db} onNavigate={setActiveSection} />
          )}
          {activeSection === 'schema' && <SchemaSection />}
          {activeSection === 'forms' && (
            <FormsAndDataSection
              db={db}
              onAddBakim={handleAddBakim}
              onAddMusteri={handleAddMusteri}
              onAddCihaz={handleAddCihaz}
              onAddParca={handleAddParca}
              onResetData={handleResetData}
            />
          )}
          {activeSection === 'queries' && <SqlLabSection db={db} />}
          {activeSection === 'reports' && <ReportsSection db={db} />}
          {activeSection === 'ai-query' && <AiQuerySection db={db} />}
          {activeSection === 'ai-diagrams' && (
            <AiDiagramsSection db={db} onAddBakim={handleAddBakim} />
          )}
        </main>
      </div>
    </div>
  );
}
