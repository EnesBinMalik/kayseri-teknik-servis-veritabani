import React, { useState } from 'react';
import { Copy, Check, KeyRound, Link2, ShieldCheck } from 'lucide-react';
import { TABLE_SCHEMAS, TABLE_RELATIONS, generateTableDDL } from '../data/databaseSchema';
import { TableName } from '../types/database';

export const SchemaSection: React.FC = () => {
  const [selectedTable, setSelectedTable] = useState<TableName>('Bakim_Kayitlari');
  const [copiedTable, setCopiedTable] = useState<string | null>(null);

  const activeSchema =
    TABLE_SCHEMAS.find((s) => s.tableName === selectedTable) ?? TABLE_SCHEMAS[0];

  const handleCopyDDL = async (tableName: TableName) => {
    const schema = TABLE_SCHEMAS.find((s) => s.tableName === tableName);
    if (!schema) return;
    await navigator.clipboard.writeText(generateTableDDL(schema));
    setCopiedTable(tableName);
    setTimeout(() => setCopiedTable(null), 2000);
  };

  const isRelatedToSelected = (table: TableName) => {
    if (table === selectedTable) return true;
    return TABLE_RELATIONS.some(
      (r) =>
        (r.fromTable === selectedTable && r.toTable === table) ||
        (r.toTable === selectedTable && r.fromTable === table)
    );
  };

  return (
    <div className="space-y-6">
      {/* Interactive ER Diagram Canvas */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              İlişkisel Varlık-Bağıntı (ER) Diyagramı
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Bir tabloya tıklayarak alan veri tiplerini, doğrulama kurallarını ve HSQLDB DDL kodunu inceleyin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-amber-600" />
              <span>PK: Birincil Anahtar</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-blue-700" />
              <span>FK: Yabancı Anahtar (1:N)</span>
            </span>
          </div>
        </div>

        {/* Visual ER Schema Grid + SVG Connectors (Desktop) */}
        <div className="mt-6 overflow-x-auto">
          <div className="relative mx-auto min-w-[820px] max-w-[1040px] rounded-lg border border-slate-200 bg-slate-50/70 p-6">
            {/* SVG Relationship Lines Layer */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 1000 500"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* Musteriler (1) -> Cihazlar (N) */}
              <path
                d="M 270 115 L 365 115"
                fill="none"
                stroke={
                  selectedTable === 'Musteriler' || selectedTable === 'Cihazlar'
                    ? '#1D4ED8'
                    : '#94A3B8'
                }
                strokeWidth={
                  selectedTable === 'Musteriler' || selectedTable === 'Cihazlar' ? '2.5' : '1.5'
                }
              />
              <text x="278" y="106" className="fill-slate-700 font-mono text-[11px] font-bold">
                1
              </text>
              <text x="348" y="106" className="fill-blue-700 font-mono text-[11px] font-bold">
                N
              </text>

              {/* Cihazlar (1) -> Bakim_Kayitlari (N) */}
              <path
                d="M 605 115 L 685 115 L 685 165"
                fill="none"
                stroke={
                  selectedTable === 'Cihazlar' || selectedTable === 'Bakim_Kayitlari'
                    ? '#1D4ED8'
                    : '#94A3B8'
                }
                strokeWidth={
                  selectedTable === 'Cihazlar' || selectedTable === 'Bakim_Kayitlari'
                    ? '2.5'
                    : '1.5'
                }
              />
              <text x="615" y="106" className="fill-slate-700 font-mono text-[11px] font-bold">
                1
              </text>
              <text x="692" y="156" className="fill-blue-700 font-mono text-[11px] font-bold">
                N
              </text>

              {/* Teknisyenler (1) -> Bakim_Kayitlari (N) */}
              <path
                d="M 270 365 L 485 365 L 485 300 L 620 300"
                fill="none"
                stroke={
                  selectedTable === 'Teknisyenler' || selectedTable === 'Bakim_Kayitlari'
                    ? '#1D4ED8'
                    : '#94A3B8'
                }
                strokeWidth={
                  selectedTable === 'Teknisyenler' || selectedTable === 'Bakim_Kayitlari'
                    ? '2.5'
                    : '1.5'
                }
              />
              <text x="278" y="356" className="fill-slate-700 font-mono text-[11px] font-bold">
                1
              </text>
              <text x="602" y="292" className="fill-blue-700 font-mono text-[11px] font-bold">
                N
              </text>

              {/* Parcalar (1) -> Bakim_Kayitlari (N) */}
              <path
                d="M 605 395 L 775 395 L 775 355"
                fill="none"
                stroke={
                  selectedTable === 'Parcalar' || selectedTable === 'Bakim_Kayitlari'
                    ? '#1D4ED8'
                    : '#94A3B8'
                }
                strokeWidth={
                  selectedTable === 'Parcalar' || selectedTable === 'Bakim_Kayitlari'
                    ? '2.5'
                    : '1.5'
                }
                strokeDasharray="5 3"
              />
              <text x="615" y="386" className="fill-slate-700 font-mono text-[11px] font-bold">
                1
              </text>
              <text x="782" y="370" className="fill-blue-700 font-mono text-[11px] font-bold">
                0..N
              </text>
            </svg>

            {/* 5 Entity Cards Positioned Cleanly in Grid */}
            <div className="relative z-10 grid grid-cols-3 gap-6">
              {/* Column 1: Musteriler (top) & Teknisyenler (bottom) */}
              <div className="flex flex-col justify-between gap-10">
                <EntityNode
                  tableName="Musteriler"
                  selected={selectedTable === 'Musteriler'}
                  related={isRelatedToSelected('Musteriler')}
                  onSelect={() => setSelectedTable('Musteriler')}
                  fields={[
                    { name: 'Musteri_ID', badge: 'PK', type: 'INTEGER' },
                    { name: 'Ad_Soyad', badge: '', type: 'VARCHAR(100)' },
                    { name: 'Firma_Adi', badge: '', type: 'VARCHAR(120)' },
                    { name: 'Telefon', badge: 'UQ', type: 'VARCHAR(15)' },
                    { name: 'Ilce', badge: '', type: 'VARCHAR(40)' },
                  ]}
                />

                <EntityNode
                  tableName="Teknisyenler"
                  selected={selectedTable === 'Teknisyenler'}
                  related={isRelatedToSelected('Teknisyenler')}
                  onSelect={() => setSelectedTable('Teknisyenler')}
                  fields={[
                    { name: 'Teknisyen_ID', badge: 'PK', type: 'INTEGER' },
                    { name: 'Ad_Soyad', badge: '', type: 'VARCHAR(100)' },
                    { name: 'Uzmanlik_Alani', badge: '', type: 'VARCHAR(100)' },
                    { name: 'Saatlik_Ucret', badge: '', type: 'DECIMAL(10,2)' },
                    { name: 'Aktif_Durum', badge: '', type: 'BOOLEAN' },
                  ]}
                />
              </div>

              {/* Column 2: Cihazlar (top) & Parcalar (bottom) */}
              <div className="flex flex-col justify-between gap-10">
                <EntityNode
                  tableName="Cihazlar"
                  selected={selectedTable === 'Cihazlar'}
                  related={isRelatedToSelected('Cihazlar')}
                  onSelect={() => setSelectedTable('Cihazlar')}
                  fields={[
                    { name: 'Cihaz_ID', badge: 'PK', type: 'INTEGER' },
                    { name: 'Musteri_ID', badge: 'FK', type: 'INTEGER' },
                    { name: 'Cihaz_Turu', badge: '', type: 'VARCHAR(60)' },
                    { name: 'Marka / Model', badge: '', type: 'VARCHAR' },
                    { name: 'Seri_No', badge: 'UQ', type: 'VARCHAR(60)' },
                    { name: 'Garanti_Bitis', badge: '', type: 'DATE' },
                  ]}
                />

                <EntityNode
                  tableName="Parcalar"
                  selected={selectedTable === 'Parcalar'}
                  related={isRelatedToSelected('Parcalar')}
                  onSelect={() => setSelectedTable('Parcalar')}
                  fields={[
                    { name: 'Parca_ID', badge: 'PK', type: 'INTEGER' },
                    { name: 'Parca_Kodu', badge: 'UQ', type: 'VARCHAR(30)' },
                    { name: 'Parca_Adi', badge: '', type: 'VARCHAR(120)' },
                    { name: 'Stok_Miktari', badge: '', type: 'INTEGER' },
                    { name: 'Kritik_Stok', badge: '', type: 'INTEGER' },
                    { name: 'Birim_Fiyat', badge: '', type: 'DECIMAL(10,2)' },
                  ]}
                />
              </div>

              {/* Column 3: Bakim_Kayitlari (Center-Right Hub) */}
              <div className="flex items-center">
                <EntityNode
                  tableName="Bakim_Kayitlari"
                  selected={selectedTable === 'Bakim_Kayitlari'}
                  related={isRelatedToSelected('Bakim_Kayitlari')}
                  onSelect={() => setSelectedTable('Bakim_Kayitlari')}
                  fields={[
                    { name: 'Bakim_ID', badge: 'PK', type: 'INTEGER' },
                    { name: 'Cihaz_ID', badge: 'FK', type: 'INTEGER' },
                    { name: 'Teknisyen_ID', badge: 'FK', type: 'INTEGER' },
                    { name: 'Parca_ID', badge: 'FK?', type: 'INTEGER' },
                    { name: 'Parca_Adedi', badge: '', type: 'INTEGER' },
                    { name: 'Gelis_Tarihi', badge: '', type: 'DATE' },
                    { name: 'Tamamlanma_Tarihi', badge: '', type: 'DATE' },
                    { name: 'Iscilik_Ucreti', badge: '', type: 'DECIMAL(10,2)' },
                    { name: 'Durum', badge: '', type: 'VARCHAR(25)' },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Table Switcher Bar */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {TABLE_SCHEMAS.map((t) => (
            <button
              key={t.tableName}
              type="button"
              onClick={() => setSelectedTable(t.tableName)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedTable === t.tableName
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t.tableName}
            </button>
          ))}
        </div>
      </section>

      {/* Active Table Detailed Specification */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Tablo Tasarımı</span>
              <span aria-hidden="true">·</span>
              <span>{activeSchema.fields.length} Alan</span>
              <span aria-hidden="true">·</span>
              <span>{activeSchema.checkConstraints.length} Kısıtlama</span>
            </div>
            <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">
              {activeSchema.tableName} ({activeSchema.displayName})
            </h3>
            <p className="mt-1 text-sm text-slate-600">{activeSchema.purpose}</p>
          </div>

          <button
            type="button"
            onClick={() => handleCopyDDL(activeSchema.tableName)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {copiedTable === activeSchema.tableName ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                <span>DDL Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-500" />
                <span>CREATE TABLE Kopyala</span>
              </>
            )}
          </button>
        </div>

        {/* Field Dictionary Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2.5 font-semibold">Alan Adı</th>
                <th className="px-3 py-2.5 font-semibold">Anahtar</th>
                <th className="px-3 py-2.5 font-semibold">OpenOffice Base Tipi</th>
                <th className="px-3 py-2.5 font-semibold">Uzunluk / Format</th>
                <th className="px-3 py-2.5 font-semibold">Zorunlu</th>
                <th className="px-3 py-2.5 font-semibold">Doğrulama Kuralı &amp; Açıklama</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeSchema.fields.map((field) => (
                <tr key={field.name} className="hover:bg-slate-50/80">
                  <td className="px-3 py-2.5 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {field.name}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {field.keyType === 'PK' && (
                      <span className="inline-block rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800 border border-amber-200">
                        PK
                      </span>
                    )}
                    {field.keyType === 'FK' && (
                      <span className="inline-block rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-800 border border-blue-200">
                        FK
                      </span>
                    )}
                    {field.keyType === 'UQ' && (
                      <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 border border-slate-200">
                        UQ
                      </span>
                    )}
                    {field.keyType === '-' && <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                    {field.baseType}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">
                    {field.lengthOrFormat}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className={field.nullable ? 'text-slate-500' : 'font-medium text-slate-900'}>
                      {field.nullable ? 'İsteğe Bağlı' : 'Evet (NOT NULL)'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">
                    <div className="font-medium text-slate-800">{field.validationRule}</div>
                    <div className="text-slate-500">{field.description}</div>
                    {field.references && (
                      <div className="mt-0.5 font-mono text-[11px] text-blue-700">
                        Referans: {field.references}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Constraints & DDL Code Side-by-Side */}
        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <span>HSQLDB CHECK ve Bütünlük Kuralları</span>
              </h4>
              <ul className="mt-2.5 space-y-2">
                {activeSchema.checkConstraints.map((c) => (
                  <li
                    key={c}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800"
                  >
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-700">Referans Bütünlüğü Davranışı</h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                {activeSchema.cascadeRules.map((rule) => (
                  <li key={rule}>• {rule}</li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              OpenOffice Base DDL (Araçlar &gt; SQL)
            </h4>
            <pre className="mt-2.5 overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {generateTableDDL(activeSchema)}
            </pre>
          </div>
        </div>
      </section>

      {/* Complete 1:N Relationship Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="font-display text-base font-semibold text-slate-900">
          Referans Bütünlüğü ve İlişki Matrisi (1:N)
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2.5 font-semibold">Kod</th>
                <th className="px-3 py-2.5 font-semibold">Ana Tablo (1)</th>
                <th className="px-3 py-2.5 font-semibold">Bağımlı Tablo (N)</th>
                <th className="px-3 py-2.5 font-semibold">Silme Kuralı</th>
                <th className="px-3 py-2.5 font-semibold">Güncelleme</th>
                <th className="px-3 py-2.5 font-semibold">İş Mantığı Açıklaması</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TABLE_RELATIONS.map((rel) => (
                <tr key={rel.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {rel.id}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-800 whitespace-nowrap">
                    {rel.fromTable}.{rel.fromField}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-blue-700 whitespace-nowrap">
                    {rel.toTable}.{rel.toField}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                    {rel.onDelete}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                    {rel.onUpdate}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{rel.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

interface EntityNodeProps {
  tableName: TableName;
  selected: boolean;
  related: boolean;
  onSelect: () => void;
  fields: { name: string; badge: string; type: string }[];
}

const EntityNode: React.FC<EntityNodeProps> = ({
  tableName,
  selected,
  related,
  onSelect,
  fields,
}) => {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-lg border text-left transition-all duration-150 ${
        selected
          ? 'border-blue-700 bg-white ring-2 ring-blue-700/15'
          : related
          ? 'border-slate-300 bg-white hover:border-blue-400'
          : 'border-slate-200 bg-white/85 opacity-80 hover:opacity-100'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b px-3.5 py-2 ${
          selected
            ? 'border-blue-100 bg-blue-700 text-white rounded-t-[7px]'
            : 'border-slate-200 bg-slate-100/80 text-slate-900 rounded-t-[7px]'
        }`}
      >
        <span className="font-mono text-xs font-semibold">{tableName}</span>
        <span
          className={`text-[11px] ${selected ? 'text-blue-100' : 'text-slate-500'}`}
        >
          Tablo
        </span>
      </div>
      <div className="divide-y divide-slate-100 px-3.5 py-1.5">
        {fields.map((f) => (
          <div key={f.name} className="flex items-center justify-between gap-2 py-1 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              {f.badge && (
                <span
                  className={`font-mono text-[10px] font-bold shrink-0 ${
                    f.badge === 'PK'
                      ? 'text-amber-700'
                      : f.badge.startsWith('FK')
                      ? 'text-blue-700'
                      : 'text-slate-500'
                  }`}
                >
                  {f.badge}
                </span>
              )}
              <span className="truncate font-mono text-slate-800">{f.name}</span>
            </div>
            <span className="font-mono text-[10px] text-slate-400 shrink-0">{f.type}</span>
          </div>
        ))}
      </div>
    </button>
  );
};
