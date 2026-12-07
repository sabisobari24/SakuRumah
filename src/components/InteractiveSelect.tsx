import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, Search, X } from 'lucide-react';
import { getCategoryVisual } from '../lib/categoryIcons';
import { EXPENSE_CATEGORIES } from '../types/finance';

interface CategoryPickerProps {
  label: string;
  value: string;
  options: string[];
  onChange: (nextValue: string) => void;
  showGroupSubtitle?: boolean;
}

export const InteractiveCategoryPicker: React.FC<CategoryPickerProps> = ({
  label,
  value,
  options,
  onChange,
  showGroupSubtitle = true,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedVisual = getCategoryVisual(value);
  const SelectedIcon = selectedVisual.icon;

  const filtered = useMemo(
    () => options.filter((opt) => opt.toLowerCase().includes(query.trim().toLowerCase())),
    [options, query]
  );

  const groupedOptions = useMemo(() => {
    if (!showGroupSubtitle) {
      return [{ title: null as string | null, items: filtered }];
    }
    const needsSet = new Set(
      EXPENSE_CATEGORIES.filter((c) => c.group === 'needs').map((c) => c.name)
    );
    const wantsSet = new Set(
      EXPENSE_CATEGORIES.filter((c) => c.group === 'wants').map((c) => c.name)
    );
    const needs = filtered.filter((opt) => needsSet.has(opt));
    const wants = filtered.filter((opt) => wantsSet.has(opt));
    const others = filtered.filter((opt) => !needsSet.has(opt) && !wantsSet.has(opt));

    const groups: { title: string | null; items: string[] }[] = [];
    if (needs.length > 0) groups.push({ title: 'Kebutuhan Pokok', items: needs });
    if (wants.length > 0) groups.push({ title: 'Keinginan & Gaya Hidup', items: wants });
    if (others.length > 0) groups.push({ title: 'Lainnya', items: others });
    return groups;
  }, [filtered, showGroupSubtitle]);

  const handleSelect = (opt: string) => {
    onChange(opt);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
        {label}
      </label>

      {/* Interactive Trigger Card */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        className="w-full min-h-[58px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-[#005CE6] dark:hover:border-sky-500 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] shadow-2xs"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${selectedVisual.bgClass} ${selectedVisual.textClass}`}
          >
            <SelectedIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {value}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {showGroupSubtitle && selectedVisual.subtitle
                ? `${selectedVisual.subtitle} · Ketuk untuk ganti`
                : 'Ketuk untuk memilih kategori'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052CC] dark:text-sky-400 shrink-0">
          <span className="hidden sm:inline">Pilih</span>
          <ChevronRight className="w-4 h-4" />
        </span>
      </button>

      {/* Spacious Interactive Bottom-Sheet / Modal Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Pilih ${label}`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[84vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            {/* Header + Search */}
            <div className="px-5 pt-3 pb-3.5 border-b border-slate-100 dark:border-slate-800 space-y-3 bg-white dark:bg-slate-900">
              <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    Pilih {label}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {options.length} pilihan tersedia
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup pilihan"
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {options.length > 5 && (
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama kategori..."
                    className="w-full min-h-[42px] pl-10 pr-9 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FC] dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-[#005CE6]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Scrollable Interactive Icon Grid */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-4 sm:p-5 space-y-4 bg-[#F4F7FC] dark:bg-slate-950 pb-safe">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Kategori tidak ditemukan
                </p>
              ) : (
                groupedOptions.map((grp) => (
                  <div key={grp.title || 'all'} className="space-y-2.5">
                    {grp.title && (
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                        {grp.title}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {grp.items.map((opt) => {
                        const visual = getCategoryVisual(opt);
                        const Icon = visual.icon;
                        const isSelected = opt === value;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleSelect(opt)}
                            className={`min-h-[58px] rounded-2xl p-3 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.98] ${
                              isSelected
                                ? 'bg-white dark:bg-slate-900 border-2 border-[#005CE6] shadow-md shadow-blue-600/10'
                                : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${visual.bgClass} ${visual.textClass}`}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                                  {opt}
                                </p>
                                {showGroupSubtitle && visual.subtitle && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    {visual.subtitle}
                                  </p>
                                )}
                              </div>
                            </div>
                            {isSelected && (
                              <CheckCircle2 className="w-5 h-5 text-[#005CE6] dark:text-sky-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
