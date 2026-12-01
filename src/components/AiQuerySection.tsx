import React, { useState } from 'react';
import {
  Send,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  ArrowRight,
  Download,
} from 'lucide-react';
import { DatabaseState } from '../types/database';
import { downloadTextFile } from '../utils/exportUtils';

interface AiQuerySectionProps {
  db: DatabaseState;
}

interface AiQueryResult {
  sql: string;
  explanation: string;
  summaryAnswer: string;
  traversedTables: string[];
  columns: string[];
  rows: string[][];
}

const SAMPLE_QUESTIONS = [
  'Kayseri OSB bölgesindeki firmaların toplam bakım maliyeti ve cihaz sayısı nedir?',
  'Hangi cihazlar birden fazla kez arıza yaptı ve toplam onarım gideri ne kadar?',
  'Kritik stok sınırının altındaki yedek parçalar hangi bekleyen iş emirlerini etkiliyor?',
  'Garanti süresi devam eden cihazların bakım kayıtlarını ve sorumlu teknisyenleri listele.',
];

export const AiQuerySection: React.FC<AiQuerySectionProps> = ({ db }) => {
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiQueryResult | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const runAiQuery = async (targetQuestion: string) => {
    const trimmed = targetQuestion.trim();
    if (trimmed.length < 3) {
      setError('Lütfen en az 3 karakterlik bir soru yazın.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, db }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Sorgu işlenirken bir hata oluştu.');
      }
      setResult(data as AiQueryResult);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sunucu bağlantısı başarısız.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAiQuery(question);
  };

  const handleCopySql = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleDownloadCsv = () => {
    if (!result) return;
    const csvLines = [
      result.columns.join(';'),
      ...result.rows.map((r) =>
        r.map((cell) => (cell.includes(';') ? `"${cell.replace(/"/g, '""')}"` : cell)).join(';')
      ),
    ];
    downloadTextFile(
      'AI_Sorgu_Sonucu.csv',
      '\uFEFF' + csvLines.join('\r\n'),
      'text/csv;charset=utf-8'
    );
  };

  return (
    <div className="space-y-6">
      {/* Prompt Input Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Yapay Zeka Doğal Dil Sorgulama (NL-to-HSQLDB)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Türkçe soru sorun; sistem canlı 5 tabloyu analiz ederek OpenOffice Base HSQLDB SQL sorgusu, tablo birleştirme yolu ve sonuç tablosu üretsin.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500">
              {db.bakimKayitlari.length} bakım · {db.cihazlar.length} cihaz bağlı
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Örn: En yüksek işçilik cirosu üreten teknisyen kimdir?"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analiz Ediliyor</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Sorguyu Çalıştır</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">Örnek İş Soruları</p>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {SAMPLE_QUESTIONS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setQuestion(sample);
                    runAiQuery(sample);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-left text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/40 hover:text-slate-900"
                >
                  {sample}
                </button>
              ))}
            </div>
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
      </section>

      {/* AI Query Result Output */}
      {result && (
        <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
          {/* Summary & Traversed Tables Diagram */}
          <div className="grid grid-cols-1 gap-6 border-b border-slate-200 pb-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">Yapay Zeka Yanıt Özeti</h3>
              <p className="text-sm leading-relaxed font-medium text-slate-900">
                {result.summaryAnswer}
              </p>
              <p className="text-xs leading-relaxed text-slate-600">{result.explanation}</p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h4 className="text-xs font-semibold text-slate-900">
                Sorgu İlişki Yolu (Join Akışı)
              </h4>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {result.traversedTables.map((tbl, idx) => (
                  <React.Fragment key={`${tbl}-${idx}`}>
                    <span className="rounded border border-blue-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-blue-700">
                      {tbl}
                    </span>
                    {idx < result.traversedTables.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Generated HSQLDB SQL */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-900">
                Üretilen OpenOffice Base SQL (HSQLDB 1.8)
              </h3>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-700" />
                    <span>Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-slate-500" />
                    <span>SQL Kopyala</span>
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {result.sql}
            </pre>
          </div>

          {/* Result Table */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-900">
                Canlı Sonuç Tablosu ({result.rows.length} satır)
              </h3>
              {result.rows.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3 w-3 text-slate-500" />
                  <span>Sonucu CSV İndir</span>
                </button>
              )}
            </div>

            {result.rows.length === 0 ? (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                Sorgu koşulunu sağlayan satır bulunamadı.
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      {result.columns.map((col, idx) => (
                        <th key={idx} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/80">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3 py-2.5 text-slate-800 tabular-nums"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
