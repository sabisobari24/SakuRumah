import React from 'react';
import { Download, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (isInstalled || !isInstallable) return null;

  return (
    <button
      type="button"
      onClick={() => void install()}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#005CE6] to-[#007BFF] text-white font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 min-h-[44px] ${
        variant === 'full' ? 'w-full px-4 py-2.5 text-sm' : 'px-3.5 py-2 text-xs'
      }`}
    >
      <Download className="w-4 h-4 shrink-0" />
      <span>Instal SakuRumah</span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline · Data tersimpan aktif</span>
    </div>
  );
};
