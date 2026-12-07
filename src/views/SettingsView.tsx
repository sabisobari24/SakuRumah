import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  LogOut,
  Moon,
  Plus,
  Radio,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { formatNumberInput, parseNumberInput } from '../lib/formatters';
import { Family, FamilyInvite, UserProfile } from '../types/finance';

interface SettingsViewProps {
  family: Family;
  profile: UserProfile | null;
  activeInvite: FamilyInvite | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onUpdateFamily: (updates: {
    name: string;
    memberLabels: string[];
    monthlyIncomeTarget: number;
    needsRatio: number;
    wantsRatio: number;
    savingInvestRatio: number;
  }) => Promise<void>;
  onCreateInviteCode: () => Promise<string | null>;
  onJoinFamilyByCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  onLogout: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  family,
  profile,
  activeInvite,
  darkMode,
  onToggleDarkMode,
  onUpdateFamily,
  onCreateInviteCode,
  onJoinFamilyByCode,
  onLogout,
}) => {
  const [name, setName] = useState(family.name);
  const [incomeDisplay, setIncomeDisplay] = useState(
    formatNumberInput(String(family.monthlyIncomeTarget))
  );
  const [memberLabels, setMemberLabels] = useState<string[]>(family.memberLabels);
  const [newMember, setNewMember] = useState('');
  const [needsRatio, setNeedsRatio] = useState(family.needsRatio);
  const [wantsRatio, setWantsRatio] = useState(family.wantsRatio);
  const [savingInvestRatio, setSavingInvestRatio] = useState(family.savingInvestRatio);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [generatedCode, setGeneratedCode] = useState<string | null>(activeInvite?.code ?? null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);

  const isOwner = !profile || family.ownerId === profile.uid;
  const ratioSum = needsRatio + wantsRatio + savingInvestRatio;
  const displayInviteCode = generatedCode || activeInvite?.code || null;

  useEffect(() => {
    setName(family.name);
    setIncomeDisplay(formatNumberInput(String(family.monthlyIncomeTarget)));
    setMemberLabels(family.memberLabels);
    setNeedsRatio(family.needsRatio);
    setWantsRatio(family.wantsRatio);
    setSavingInvestRatio(family.savingInvestRatio);
  }, [family]);

  const handleAddMember = () => {
    const clean = newMember.trim();
    if (!clean || memberLabels.length >= 10 || memberLabels.includes(clean)) return;
    setMemberLabels([...memberLabels, clean]);
    setNewMember('');
  };

  const handleRemoveMember = (label: string) => {
    if (memberLabels.length <= 1) return;
    setMemberLabels(memberLabels.filter((m) => m !== label));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ratioSum !== 100 || !name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await onUpdateFamily({
        name: name.trim(),
        memberLabels,
        monthlyIncomeTarget: parseNumberInput(incomeDisplay),
        needsRatio,
        wantsRatio,
        savingInvestRatio,
      });
      setFeedback('Tersimpan.');
    } catch {
      setFeedback('Gagal menyimpan perubahan. Pastikan koneksi stabil.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateInvite = async () => {
    setJoinFeedback(null);
    try {
      const code = await onCreateInviteCode();
      if (code) setGeneratedCode(code);
    } catch {
      setJoinFeedback('Gagal membuat kode undangan. Coba lagi.');
    }
  };

  const handleCopyInvite = async () => {
    if (!displayInviteCode) return;
    try {
      await navigator.clipboard.writeText(displayInviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setJoinFeedback(`Kode undangan: ${displayInviteCode}`);
    }
  };

  const handleJoinFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinFeedback(null);
    try {
      const res = await onJoinFamilyByCode(joinCodeInput);
      setJoinFeedback(res.message);
      if (res.ok) setJoinCodeInput('');
    } catch {
      setJoinFeedback('Gagal bergabung ke keluarga. Periksa kode undangan dan koneksi Anda.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
        Pengaturan
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-[#0052CC] dark:text-sky-400 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Profil &amp; Target Rasio
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Nama Keluarga
              </label>
              <input
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Target Masuk/Bln (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={incomeDisplay}
                onChange={(e) => setIncomeDisplay(formatNumberInput(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-sm font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Rasio Sehat (Total 100%)
              </label>
              <span
                className={`text-xs font-mono font-bold ${
                  ratioSum === 100 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {ratioSum}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">Kebutuhan</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={needsRatio}
                  onChange={(e) => setNeedsRatio(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-sm font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">Keinginan</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={wantsRatio}
                  onChange={(e) => setWantsRatio(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-sm font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">Tabungan+Inv</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={savingInvestRatio}
                  onChange={(e) => setSavingInvestRatio(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-sm font-bold text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Anggota Keluarga
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={30}
                value={newMember}
                onChange={(e) => setNewMember(e.target.value)}
                placeholder="Nama anggota"
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddMember}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-1">
              {memberLabels.map((m) => (
                <div key={m} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-slate-800 dark:text-slate-200">{m}</span>
                  {memberLabels.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m)}
                      aria-label={`Hapus ${m}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {!isOwner && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Profil dan rasio hanya dapat diubah oleh pembuat keluarga.
            </p>
          )}

          {feedback && <p className="text-xs font-semibold text-green-600 dark:text-green-400">{feedback}</p>}

          <button
            type="submit"
            disabled={!isOwner || saving || ratioSum !== 100}
            className="w-full sm:w-auto min-h-[44px] rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 disabled:opacity-50 text-white text-sm font-semibold px-6 py-2.5 shadow-sm shadow-blue-600/20"
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Radio className="w-4 h-4 text-green-500 shrink-0" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                  Sinkronisasi Keluarga
                </h2>
              </div>
              <span className="font-mono text-xs font-semibold text-[#0052CC] dark:text-sky-400 shrink-0">
                {family.memberUids.length} akun
              </span>
            </div>

            {displayInviteCode ? (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F4F7FC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
                <span className="font-mono text-sm sm:text-base font-bold tracking-wider text-slate-900 dark:text-white truncate">
                  {displayInviteCode}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyInvite()}
                  className="min-h-[40px] px-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleCreateInvite()}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2"
              >
                <Link2 className="w-4 h-4 text-[#0052CC] dark:text-sky-400" />
                <span>Buat Kode Undang</span>
              </button>
            )}

            <form onSubmit={handleJoinFamily} className="flex gap-2">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="Kode undangan"
                className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono text-xs uppercase text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#0052CC] to-[#007BFF] hover:opacity-95 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Gabung
              </button>
            </form>
            {joinFeedback && (
              <p className="text-xs font-medium text-green-600 dark:text-green-400">
                {joinFeedback}
              </p>
            )}
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Tampilan
            </h2>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-[#0052CC] dark:text-sky-400" />}
              <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {profile?.displayName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{profile?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="w-full min-h-[44px] rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
