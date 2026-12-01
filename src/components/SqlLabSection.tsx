import React, { useMemo, useState } from 'react';
import { Copy, Check, Play, Download } from 'lucide-react';
import { DatabaseState } from '../types/database';
import { SQL_QUERIES } from '../data/queriesAndDocs';
import { downloadTextFile, formatCurrencyTRY } from '../utils/exportUtils';

interface SqlLabSectionProps {
  db: DatabaseState;
}

export const SqlLabSection: React.FC<SqlLabSectionProps> = ({ db }) => {
  const [selectedQueryId, setSelectedQueryId] = useState<string>(SQL_QUERIES[0].id);
  const [copiedSql, setCopiedSql] = useState(false);

  const activeQuery =
    SQL_QUERIES.find((q) => q.id === selectedQueryId) ?? SQL_QUERIES[0];

  const rows = useMemo(() => activeQuery.evaluate(db), [activeQuery, db]);

  const handleCopySql = async () => {
    await navigator.clipboard.writeText(activeQuery.sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleExportResultCsv = () => {
    const headers = activeQuery.columns.map((c) => c.label);
    const lines = [
      headers.join(';'),
      ...rows.map((r) =>
        activeQuery.columns
          .map((col) => {
            const val = r[col.key];
            if (val === null || val === undefined) return '';
            const str = String(val);
            return str.includes(';') ? `"${str}"` : str;
          })
          .join(';')
      ),
    ];
    downloadTextFile(`${activeQuery.code}.csv`, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              OpenOffice Base SQL Sorgu Laboratuvarı
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              HSQLDB sözdizimiyle yazılmış 6 karar destek sorgusu canlı veritabanı durumu üzerinde anlık çalıştırılır.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 whitespace-nowrap">
            6 Kayıtlı Sorgu · HSQLDB 1.8
          </span>
        </div>

        {/* Query Selector Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {SQL_QUERIES.map((query) => {
            const isSelected = query.id === activeQuery.id;
            return (
              <button
                key={query.id}
                type="button"
                onClick={() => setSelectedQueryId(query.id)}
                className={`rounded-lg border p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/50'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-semibold text-blue-700 truncate">
                    {query.code}
                  </span>
                  <span className="text-slate-500 shrink-0">{query.category}</span>
                </div>
                <div className="mt-1.5 text-xs font-semibold text-slate-900">
                  {query.title}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Query SQL & Output */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono text-blue-700">{activeQuery.code}</span>
              <span aria-hidden="true">·</span>
              <span>{activeQuery.category}</span>
            </div>
            <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
              {activeQuery.title}
            </h3>
            <p className="mt-1 text-xs text-slate-600">{activeQuery.description}</p>
            <p className="mt-1 text-xs font-medium text-slate-800">
              İş Sorusu: {activeQuery.businessQuestion}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedSql ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  <span>SQL Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                  <span>SQL Kopyala</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleExportResultCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Sonucu CSV İndir</span>
            </button>
          </div>
        </div>

        {/* SQL Code Block */}
        <div className="mt-4">
          <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-slate-200 bg-slate-100 px-4 py-2 text-xs text-slate-600">
            <span className="font-mono font-medium">OpenOffice Base · SQL Görünümü</span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700">
              <Play className="h-3 w-3" />
              <span>Canlı Çalıştırıldı ({rows.length} satır)</span>
            </span>
          </div>
          <pre className="overflow-x-auto rounded-b-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {activeQuery.sql}
          </pre>
        </div>

        {/* Query Results Data Grid */}
        <div className="mt-6">
          <h4 className="text-xs font-semibold text-slate-900">Sorgu Sonuç Tablosu</h4>
          {rows.length === 0 ? (
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              Bu sorgu kriterine uyan kayıt bulunamadı.
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    {activeQuery.columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-3 py-2.5 font-semibold whitespace-nowrap ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80">
                      {activeQuery.columns.map((col) => {
                        const raw = row[col.key];
                        let rendered: React.ReactNode = String(raw ?? '-');

                        if (col.format === 'currency' && typeof raw === 'number') {
                          rendered = formatCurrencyTRY(raw);
                        } else if (col.key === 'Garanti_Durumu') {
                          const inWarranty = raw === 'Garanti Kapsamında';
                          rendered = (
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium border ${
                                inWarranty
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border-red-200 bg-red-50 text-red-800'
                              }`}
                            >
                              {String(raw)}
                            </span>
                          );
                        } else if (col.key === 'Stok_Durumu') {
                          const isCrit = String(raw).startsWith('KRİTİK');
                          rendered = (
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium border ${
                                isCrit
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              }`}
                            >
                              {String(raw)}
                            </span>
                          );
                        }

                        return (
                          <td
                            key={col.key}
                            className={`px-3 py-2.5 ${
                              col.align === 'right'
                                ? 'text-right font-mono tabular-nums text-slate-900'
                                : 'text-slate-800'
                            }`}
                          >
                            {rendered}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
