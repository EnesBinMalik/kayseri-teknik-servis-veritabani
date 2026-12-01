import React from 'react';
import {
  LayoutGrid,
  GitFork,
  ClipboardList,
  Database,
  FileSpreadsheet,
  Bot,
  Network,
  X,
} from 'lucide-react';
import { ActiveSection } from '../types/database';

interface SidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ActiveSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Mimari & Kurulum', icon: LayoutGrid },
  { id: 'schema', label: 'ER Diyagramı & Şema', icon: GitFork },
  { id: 'forms', label: 'Formlar & Canlı Veri', icon: ClipboardList },
  { id: 'queries', label: 'SQL Sorgu Laboratuvarı', icon: Database },
  { id: 'reports', label: 'Yönetim Raporları', icon: FileSpreadsheet },
  { id: 'ai-query', label: 'Yapay Zeka Sorgulama', icon: Bot },
  { id: 'ai-diagrams', label: 'AI Teşhis & Diyagramlar', icon: Network },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleNavClick = (id: ActiveSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Zone */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Kayseri Teknik Servis
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Menüyü kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Ana gezinme">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Designer Attribution Block */}
        <div className="border-t border-slate-200 px-6 py-4">
          <p className="text-xs font-semibold text-slate-900">Enes Öztürk</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            OpenOffice Base (.odb) · HSQLDB 1.8
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Endüstriyel Otomasyon &amp; Veri Tasarımı
          </p>
        </div>
      </aside>
    </>
  );
};
