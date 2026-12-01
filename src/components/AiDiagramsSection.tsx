import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Wrench,
} from 'lucide-react';
import { BakimDurumu, BakimKaydi, DatabaseState } from '../types/database';
import { SQL_QUERIES } from '../data/queriesAndDocs';
import { formatCurrencyTRY, formatDateTR } from '../utils/exportUtils';

interface AiDiagramsSectionProps {
  db: DatabaseState;
  onAddBakim: (kayit: Omit<BakimKaydi, 'Bakim_ID'>) => { ok: boolean; message: string };
}

interface AiDiagnosisResult {
  rootCause: string;
  recommendedTechnicianId: number;
  recommendedTechnicianName: string;
  recommendedPartId: number;
  recommendedPartName: string;
  estimatedLaborCost: number;
  estimatedDurationDays: number;
  testSteps: string[];
  suggestedActionSummary: string;
}

type DiagramMode = 'workflow' | 'analytics' | 'dependency';

const SYMPTOM_PRESETS = [
  'Frekans inverterinde kalkış sırasında OC3 aşırı akım alarmı ve DC bara voltaj düşümü.',
  'HMI operatör panelinde sağ bölgede dokunmatik algılama kaybı ve kalibrasyon sapması.',
  '24VDC güç kaynağında yük altında voltaj dalgalanması ve aşırı ısınma.',
];

const WORKFLOW_STATES: BakimDurumu[] = [
  'Beklemede',
  'İncelemede',
  'Parça Bekliyor',
  'Tamamlandı',
  'Teslim Edildi',
];

export const AiDiagramsSection: React.FC<AiDiagramsSectionProps> = ({
  db,
  onAddBakim,
}) => {
  // AI Diagnosis state
  const [deviceId, setDeviceId] = useState<number>(db.cihazlar[0]?.Cihaz_ID ?? 1);
  const [symptom, setSymptom] = useState<string>(SYMPTOM_PRESETS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<AiDiagnosisResult | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Diagram state
  const [diagramMode, setDiagramMode] = useState<DiagramMode>('workflow');
  const [selectedStage, setSelectedStage] = useState<BakimDurumu>('Parça Bekliyor');
  const [selectedPartEdgeId, setSelectedPartEdgeId] = useState<number | null>(null);

  const musteriMap = useMemo(
    () => new Map(db.musteriler.map((m) => [m.Musteri_ID, m])),
    [db.musteriler]
  );
  const cihazMap = useMemo(
    () => new Map(db.cihazlar.map((c) => [c.Cihaz_ID, c])),
    [db.cihazlar]
  );
  const teknisyenMap = useMemo(
    () => new Map(db.teknisyenler.map((t) => [t.Teknisyen_ID, t])),
    [db.teknisyenler]
  );
  const partMap = useMemo(
    () => new Map(db.parcalar.map((p) => [p.Parca_ID, p])),
    [db.parcalar]
  );

  const handleDiagnose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (symptom.trim().length < 5) {
      setError('Lütfen en az 5 karakterlik bir arıza belirtisi yazın.');
      return;
    }
    setLoading(true);
    setError(null);
    setSaveFeedback(null);

    try {
      const response = await fetch('/api/ai/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, symptom: symptom.trim(), db }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Arıza teşhisi üretilemedi.');
      }
      setDiagnosis(data as AiDiagnosisResult);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sunucu bağlantısı kurulamadı.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRecordFromDiagnosis = () => {
    if (!diagnosis) return;
    const validTech =
      db.teknisyenler.find((t) => t.Teknisyen_ID === diagnosis.recommendedTechnicianId && t.Aktif_Durum) ??
      db.teknisyenler.find((t) => t.Aktif_Durum);

    const validPart =
      diagnosis.recommendedPartId > 0
        ? db.parcalar.find((p) => p.Parca_ID === diagnosis.recommendedPartId)
        : null;

    if (!validTech) {
      setSaveFeedback({ type: 'error', text: 'Aktif teknisyen bulunamadı.' });
      return;
    }

    const res = onAddBakim({
      Cihaz_ID: deviceId,
      Teknisyen_ID: validTech.Teknisyen_ID,
      Parca_ID: validPart ? validPart.Parca_ID : null,
      Parca_Adedi: validPart ? 1 : 0,
      Gelis_Tarihi: '2026-12-01',
      Tamamlanma_Tarihi: null,
      Ariza_Tanimi: symptom.trim(),
      Yapilan_Islem: diagnosis.suggestedActionSummary,
      Iscilik_Ucreti: Math.max(0, Math.round(diagnosis.estimatedLaborCost)),
      Durum: validPart && validPart.Stok_Miktari <= validPart.Kritik_Stok ? 'Parça Bekliyor' : 'İncelemede',
    });

    setSaveFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
  };

  // Live analytics data for Diagram 2
  const monthlyRows = useMemo(() => [...SQL_QUERIES[0].evaluate(db)].reverse(), [db]);
  const regionalRows = useMemo(() => SQL_QUERIES[5].evaluate(db), [db]);

  const maxMonthlyTotal = Math.max(
    1,
    ...monthlyRows.map((r) => Number(r.Genel_Toplam) || 0)
  );
  const maxRegionalTotal = Math.max(
    1,
    ...regionalRows.map((r) => Number(r.Bolge_Cirosu) || 0)
  );

  // Dependency Edges for Diagram 3 (Parcalar -> Cihazlar via Bakim_Kayitlari)
  const dependencyEdges = useMemo(() => {
    const map = new Map<string, { parcaId: number; cihazId: number; count: number; totalQty: number }>();
    for (const b of db.bakimKayitlari) {
      if (b.Parca_ID === null) continue;
      const key = `${b.Parca_ID}-${b.Cihaz_ID}`;
      const prev = map.get(key) ?? {
        parcaId: b.Parca_ID,
        cihazId: b.Cihaz_ID,
        count: 0,
        totalQty: 0,
      };
      prev.count += 1;
      prev.totalQty += b.Parca_Adedi;
      map.set(key, prev);
    }
    return Array.from(map.values());
  }, [db.bakimKayitlari]);

  const stageCounts = useMemo(() => {
    const counts: Record<BakimDurumu, number> = {
      Beklemede: 0,
      İncelemede: 0,
      'Parça Bekliyor': 0,
      Tamamlandı: 0,
      'Teslim Edildi': 0,
    };
    for (const b of db.bakimKayitlari) {
      counts[b.Durum] = (counts[b.Durum] ?? 0) + 1;
    }
    return counts;
  }, [db.bakimKayitlari]);

  const stageTickets = useMemo(
    () => db.bakimKayitlari.filter((b) => b.Durum === selectedStage),
    [db.bakimKayitlari, selectedStage]
  );

  return (
    <div className="space-y-6">
      {/* 1. AI Fault Diagnostics & Technician/Part Matcher */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Yapay Zeka Arıza Ön Teşhis ve Atama Asistanı
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Cihazı ve arıza belirtisini girin; yapay zeka kök neden tahmini, uygun teknisyen ataması, stoktan parça eşleştirmesi ve test adımları önersin.
          </p>
        </div>

        <form onSubmit={handleDiagnose} className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Cihaz Seçimi (Cihazlar Tablosu)
            </label>
            <select
              value={deviceId}
              onChange={(e) => setDeviceId(Number(e.target.value))}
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

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Arıza Belirtisi / Sahadan Gelen Şikayet
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={symptom}
                onChange={(e) => setSymptom(e.target.value)}
                placeholder="Örn: Servo sürücüde A.810 enkoder hatası ve ani tork kesilmesi"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Teşhis Ediliyor</span>
                  </>
                ) : (
                  <>
                    <Wrench className="h-3.5 w-3.5" />
                    <span>Ön Teşhis Oluştur</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500">Hızlı Belirti Seç:</span>
            {SYMPTOM_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSymptom(preset)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:border-blue-300 hover:bg-blue-50/40"
              >
                Senaryo {idx + 1}
              </button>
            ))}
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
            <span>{error}</span>
          </div>
        )}

        {saveFeedback && (
          <div
            role="alert"
            className={`mt-4 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-xs font-medium ${
              saveFeedback.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{saveFeedback.text}</span>
          </div>
        )}

        {diagnosis && (
          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-500">Olası Kök Neden Analizi</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-900">
                  {diagnosis.rootCause}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500">
                  Önerilen Atölye Test ve Kalibrasyon Adımları
                </h3>
                <ol className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {diagnosis.testSteps.map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-mono font-semibold text-blue-700 tabular-nums">
                        {i + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs">
              <div className="space-y-3">
                <div>
                  <span className="text-slate-500">Önerilen Teknisyen</span>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {diagnosis.recommendedTechnicianName}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Önerilen Yedek Parça</span>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {diagnosis.recommendedPartId > 0
                      ? diagnosis.recommendedPartName
                      : 'Parça değişimi öngörülmedi'}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-3">
                  <div>
                    <span className="text-slate-500">Tahmini İşçilik</span>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrencyTRY(diagnosis.estimatedLaborCost)}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Tahmini Süre</span>
                    <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                      {diagnosis.estimatedDurationDays} gün
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreateRecordFromDiagnosis}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Bakım Kaydı Olarak Ekle</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Interactive Architecture & Operational Diagrams Studio */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              İnteraktif Veritabanı Akış ve Analitik Diyagramları
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Canlı 5 tablodan beslenen iş emri yaşam döngüsü, maliyet grafikleri ve parça–cihaz bağımlılık ağı.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setDiagramMode('workflow')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                diagramMode === 'workflow'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              İş Akışı Diyagramı
            </button>
            <button
              type="button"
              onClick={() => setDiagramMode('analytics')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                diagramMode === 'analytics'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Maliyet &amp; Bölge Grafiği
            </button>
            <button
              type="button"
              onClick={() => setDiagramMode('dependency')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                diagramMode === 'dependency'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Parça–Cihaz Ağı
            </button>
          </div>
        </div>

        {/* Diagram 1: Service Ticket Lifecycle State Flow */}
        {diagramMode === 'workflow' && (
          <div className="mt-6 space-y-6">
            <div className="overflow-x-auto">
              <div className="min-w-[780px] rounded-lg border border-slate-200 bg-slate-50/70 p-6">
                <svg
                  viewBox="0 0 920 175"
                  className="h-auto w-full"
                  role="img"
                  aria-label="Teknik servis iş emri yaşam döngüsü akış diyagramı"
                >
                  <defs>
                    <marker
                      id="arrow-flow"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
                    </marker>
                  </defs>

                  {/* Connector Arrows */}
                  {[0, 1, 2, 3].map((i) => {
                    const x1 = 158 + i * 185;
                    const x2 = 192 + i * 185;
                    return (
                      <line
                        key={i}
                        x1={x1}
                        y1={82}
                        x2={x2}
                        y2={82}
                        stroke="#94A3B8"
                        strokeWidth="2"
                        markerEnd="url(#arrow-flow)"
                      />
                    );
                  })}

                  {/* Return Loop from Parça Bekliyor to İncelemede */}
                  <path
                    d="M 465 130 C 465 162, 280 162, 280 130"
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    markerEnd="url(#arrow-flow)"
                  />
                  <text
                    x="372"
                    y="165"
                    textAnchor="middle"
                    className="fill-slate-500 font-sans text-[10px]"
                  >
                    Parça Stoğa Girdiğinde Tekrar İnceleme
                  </text>

                  {/* State Nodes */}
                  {WORKFLOW_STATES.map((st, idx) => {
                    const x = 12 + idx * 185;
                    const isSelected = selectedStage === st;
                    const count = stageCounts[st];
                    return (
                      <g
                        key={st}
                        onClick={() => setSelectedStage(st)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={x}
                          y={36}
                          width="146"
                          height="92"
                          rx="8"
                          fill={isSelected ? '#1D4ED8' : '#FFFFFF'}
                          stroke={isSelected ? '#1D4ED8' : '#CBD5E1'}
                          strokeWidth={isSelected ? '2' : '1.5'}
                        />
                        <text
                          x={x + 14}
                          y={62}
                          className={`font-sans text-[12px] font-semibold ${
                            isSelected ? 'fill-white' : 'fill-slate-900'
                          }`}
                        >
                          {st}
                        </text>
                        <text
                          x={x + 14}
                          y={95}
                          className={`font-mono text-[22px] font-bold ${
                            isSelected ? 'fill-white' : 'fill-blue-700'
                          }`}
                        >
                          {count}
                        </text>
                        <text
                          x={x + 48}
                          y={94}
                          className={`font-sans text-[11px] ${
                            isSelected ? 'fill-blue-100' : 'fill-slate-500'
                          }`}
                        >
                          kayıt
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Filtered Stage Table */}
            <div>
              <h3 className="text-xs font-semibold text-slate-900">
                Seçili Aşama Kayıtları: {selectedStage} ({stageTickets.length})
              </h3>
              {stageTickets.length === 0 ? (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                  Bu aşamada şu anda iş emri bulunmuyor.
                </div>
              ) : (
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-3 py-2 font-semibold">Fiş #</th>
                        <th className="px-3 py-2 font-semibold">Cihaz</th>
                        <th className="px-3 py-2 font-semibold">Teknisyen</th>
                        <th className="px-3 py-2 font-semibold">Geliş</th>
                        <th className="px-3 py-2 font-semibold">Arıza &amp; Müdahale</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stageTickets.map((b) => {
                        const c = cihazMap.get(b.Cihaz_ID);
                        const t = teknisyenMap.get(b.Teknisyen_ID);
                        return (
                          <tr key={b.Bakim_ID}>
                            <td className="px-3 py-2 font-mono font-semibold tabular-nums">
                              #{b.Bakim_ID}
                            </td>
                            <td className="px-3 py-2 font-medium text-slate-900">
                              {c?.Marka} {c?.Model}
                            </td>
                            <td className="px-3 py-2 text-slate-700">{t?.Ad_Soyad}</td>
                            <td className="px-3 py-2 font-mono text-slate-600 tabular-nums">
                              {formatDateTR(b.Gelis_Tarihi)}
                            </td>
                            <td className="px-3 py-2 text-slate-700">{b.Ariza_Tanimi}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Diagram 2: Live Cost & Kayseri Regional Charts */}
        {diagramMode === 'analytics' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Monthly Cost Stacked Chart */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Aylık İşçilik vs. Parça Maliyeti (₺)
                </h3>
                <div className="flex items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-700" />
                    İşçilik
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-500" />
                    Parça
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {monthlyRows.map((r) => {
                  const labor = Number(r.Toplam_Iscilik) || 0;
                  const part = Number(r.Toplam_Parca_Maliyeti) || 0;
                  const total = labor + part;
                  const laborPct = (labor / maxMonthlyTotal) * 100;
                  const partPct = (part / maxMonthlyTotal) * 100;

                  return (
                    <div key={String(r.Donem)} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{String(r.Donem)}</span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrencyTRY(total)}
                        </span>
                      </div>
                      <div className="flex h-5 w-full overflow-hidden rounded bg-slate-200/70">
                        <div
                          style={{ width: `${laborPct}%` }}
                          className="h-full bg-blue-700 transition-all duration-300"
                          title={`İşçilik: ${formatCurrencyTRY(labor)}`}
                        />
                        <div
                          style={{ width: `${partPct}%` }}
                          className="h-full bg-amber-500 transition-all duration-300"
                          title={`Parça: ${formatCurrencyTRY(part)}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Kayseri Regional Breakdown Chart */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Kayseri Bölge / İlçe Servis Cirosu Dağılımı
                </h3>
                <span className="text-[11px] text-slate-500">Canlı SQL Analizi</span>
              </div>

              <div className="mt-5 space-y-3">
                {regionalRows.map((r) => {
                  const ciro = Number(r.Bolge_Cirosu) || 0;
                  const pct = (ciro / maxRegionalTotal) * 100;
                  return (
                    <div key={String(r.Ilce)} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          {String(r.Ilce)}{' '}
                          <span className="text-slate-500">
                            ({String(r.Cihaz_Sayisi)} cihaz · {String(r.Servis_Kaydi)} bakım)
                          </span>
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrencyTRY(ciro)}
                        </span>
                      </div>
                      <div className="h-5 w-full overflow-hidden rounded bg-slate-200/70">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-emerald-700 transition-all duration-300"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Diagram 3: Bipartite Parcalar <-> Cihazlar Dependency Graph */}
        {diagramMode === 'dependency' && (
          <div className="mt-6 space-y-4">
            <p className="text-xs text-slate-600">
              Sol taraftaki bir yedek parçaya tıklayarak hangi cihaz modellerinde tüketildiğini ve bağlantı yoğunluğunu izleyin.
            </p>
            <div className="overflow-x-auto">
              <div className="min-w-[780px] rounded-lg border border-slate-200 bg-slate-50/70 p-6">
                <svg
                  viewBox="0 0 900 420"
                  className="h-auto w-full"
                  role="img"
                  aria-label="Yedek parça ve cihaz arıza bağımlılık ağı diyagramı"
                >
                  {/* Column Titles */}
                  <text x="20" y="22" className="fill-slate-700 font-sans text-[12px] font-bold">
                    Parcalar (Yedek Parça Envanteri)
                  </text>
                  <text x="610" y="22" className="fill-slate-700 font-sans text-[12px] font-bold">
                    Cihazlar (Servisteki Donanımlar)
                  </text>

                  {/* Edges */}
                  {dependencyEdges.map((edge) => {
                    const pIdx = db.parcalar.findIndex((p) => p.Parca_ID === edge.parcaId);
                    const cIdx = db.cihazlar.findIndex((c) => c.Cihaz_ID === edge.cihazId);
                    if (pIdx === -1 || cIdx === -1) return null;

                    const y1 = 56 + pIdx * 58;
                    const y2 = 52 + cIdx * 45;
                    const isHighlighted =
                      selectedPartEdgeId === null || selectedPartEdgeId === edge.parcaId;

                    return (
                      <path
                        key={`${edge.parcaId}-${edge.cihazId}`}
                        d={`M 290 ${y1} C 440 ${y1}, 460 ${y2}, 605 ${y2}`}
                        fill="none"
                        stroke={
                          selectedPartEdgeId === edge.parcaId
                            ? '#1D4ED8'
                            : isHighlighted
                            ? '#64748B'
                            : '#E2E8F0'
                        }
                        strokeWidth={Math.min(5, 1.5 + edge.totalQty)}
                        opacity={isHighlighted ? 0.9 : 0.35}
                      />
                    );
                  })}

                  {/* Left Nodes: Parcalar */}
                  {db.parcalar.slice(0, 6).map((p, idx) => {
                    const y = 36 + idx * 58;
                    const isSelected = selectedPartEdgeId === p.Parca_ID;
                    return (
                      <g
                        key={p.Parca_ID}
                        onClick={() =>
                          setSelectedPartEdgeId(isSelected ? null : p.Parca_ID)
                        }
                        className="cursor-pointer"
                      >
                        <rect
                          x="20"
                          y={y}
                          width="270"
                          height="42"
                          rx="6"
                          fill={isSelected ? '#1D4ED8' : '#FFFFFF'}
                          stroke={isSelected ? '#1D4ED8' : '#CBD5E1'}
                          strokeWidth="1.5"
                        />
                        <text
                          x="32"
                          y={y + 17}
                          className={`font-mono text-[11px] font-semibold ${
                            isSelected ? 'fill-white' : 'fill-blue-700'
                          }`}
                        >
                          {p.Parca_Kodu}
                        </text>
                        <text
                          x="32"
                          y={y + 32}
                          className={`font-sans text-[10px] ${
                            isSelected ? 'fill-blue-100' : 'fill-slate-700'
                          }`}
                        >
                          {p.Parca_Adi.slice(0, 36)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Right Nodes: Cihazlar */}
                  {db.cihazlar.slice(0, 8).map((c, idx) => {
                    const y = 34 + idx * 45;
                    const connected =
                      selectedPartEdgeId !== null &&
                      dependencyEdges.some(
                        (e) => e.parcaId === selectedPartEdgeId && e.cihazId === c.Cihaz_ID
                      );
                    return (
                      <g key={c.Cihaz_ID}>
                        <rect
                          x="605"
                          y={y}
                          width="275"
                          height="36"
                          rx="6"
                          fill={connected ? '#EFF6FF' : '#FFFFFF'}
                          stroke={connected ? '#1D4ED8' : '#CBD5E1'}
                          strokeWidth={connected ? '2' : '1.2'}
                        />
                        <text
                          x="617"
                          y={y + 15}
                          className="font-sans text-[11px] font-semibold fill-slate-900"
                        >
                          {c.Marka} {c.Model.slice(0, 22)}
                        </text>
                        <text
                          x="617"
                          y={y + 29}
                          className="font-mono text-[10px] fill-slate-500"
                        >
                          {c.Seri_No}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {selectedPartEdgeId !== null && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
                Seçili Parça:{' '}
                <strong className="font-semibold text-slate-900">
                  {partMap.get(selectedPartEdgeId)?.Parca_Adi}
                </strong>{' '}
                — Toplam{' '}
                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                  {dependencyEdges
                    .filter((e) => e.parcaId === selectedPartEdgeId)
                    .reduce((s, e) => s + e.totalQty, 0)}{' '}
                  adet
                </span>{' '}
                tüketildi (Filtreyi kaldırmak için parçaya tekrar tıklayın).
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
