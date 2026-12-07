import React from 'react';

export const LakuLogo: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-9 h-9' : 'w-10 h-10';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <div
        className={`${iconSize} rounded-xl overflow-hidden shrink-0 shadow-sm ring-1 ring-[#005CE6]/20 bg-[#005CE6]`}
      >
        <img
          src="/assets/aistudio/SakuRumah_Wallet_Home_Logo_5a400e4e.png"
          alt="Logo SakuRumah"
          className="w-full h-full object-cover scale-[1.06]"
        />
      </div>
      <span className={`font-display ${textSize} font-extrabold tracking-tight`}>
        <span className="text-[#0052CC] dark:text-white">Saku</span>
        <span className="text-[#F59E0B] dark:text-amber-400">Rumah</span>
      </span>
    </div>
  );
};
