import React from 'react';
import { CatId, WeaponId } from '../game3d/types';

interface IconProps {
  className?: string;
}

export const FishCoinIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 40 40" className={className} fill="none">
    <circle cx="20" cy="20" r="17" fill="#F59E0B" stroke="#5C2706" strokeWidth="3" />
    <circle cx="20" cy="20" r="13" fill="#FDE047" />
    <path
      d="M11 20C13.5 14.5 21 13.5 26 17.5L30.5 14V26L26 22.5C21 26.5 13.5 25.5 11 20Z"
      fill="#EA580C"
      stroke="#5C2706"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <circle cx="16.5" cy="18.8" r="1.8" fill="#FFFBEB" />
    <path d="M12 10.5C15 8 20 7.5 24 8.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
  </svg>
);

export const CatnipGemIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 40 40" className={className} fill="none">
    <polygon
      points="20,4 34,15 28,35 12,35 6,15"
      fill="#0EA5E9"
      stroke="#083D63"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <polygon points="20,4 34,15 20,21 6,15" fill="#7DD3FC" />
    <polygon points="20,4 20,21 12,35 6,15" fill="#38BDF8" opacity="0.85" />
    <polygon points="20,21 34,15 28,35" fill="#0284C7" opacity="0.75" />
    <path d="M13 13L19 9" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const HeartIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="none">
    <path
      d="M18 31C18 31 5 22.8 5 13.2C5 8.6 8.5 5 13 5C15.6 5 17.4 6.4 18 7.8C18.6 6.4 20.4 5 23 5C27.5 5 31 8.6 31 13.2C31 22.8 18 31 18 31Z"
      fill="#EF4444"
      stroke="#5C1010"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <path d="M10.5 11.5C11.2 9.5 12.8 8.7 14.5 8.8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
  </svg>
);

export const PawIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 40 40" className={className} fill="none">
    <ellipse cx="20" cy="25.5" rx="9" ry="7.2" fill="#FF9EB5" stroke="#5C2706" strokeWidth="2.6" />
    <ellipse cx="10" cy="17.5" rx="3.6" ry="4.5" transform="rotate(-18 10 17.5)" fill="#FF9EB5" stroke="#5C2706" strokeWidth="2.4" />
    <ellipse cx="16.5" cy="12" rx="3.7" ry="4.8" transform="rotate(-6 16.5 12)" fill="#FF9EB5" stroke="#5C2706" strokeWidth="2.4" />
    <ellipse cx="23.5" cy="12" rx="3.7" ry="4.8" transform="rotate(6 23.5 12)" fill="#FF9EB5" stroke="#5C2706" strokeWidth="2.4" />
    <ellipse cx="30" cy="17.5" rx="3.6" ry="4.5" transform="rotate(18 30 17.5)" fill="#FF9EB5" stroke="#5C2706" strokeWidth="2.4" />
  </svg>
);

export const MysteryBoxIcon: React.FC<IconProps> = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 48 48" className={className} fill="none">
    <rect x="7" y="15" width="34" height="26" rx="5" fill="#D49A5A" stroke="#5C2E0E" strokeWidth="3" />
    <path d="M7 20H41" stroke="#8C5320" strokeWidth="2.5" />
    <rect x="20" y="15" width="8" height="26" fill="#FACC15" stroke="#5C2E0E" strokeWidth="2.4" />
    <path
      d="M24 15C20 8 11 8 13 14C14.5 17 20 15 24 15ZM24 15C28 8 37 8 35 14C33.5 17 28 15 24 15Z"
      fill="#FDE047"
      stroke="#5C2E0E"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const ZoomiesFlameIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="none">
    <path
      d="M21 4L9 20H17L14 32L27 15H19L21 4Z"
      fill="#FDE047"
      stroke="#5C2706"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const CatBadgeIcon: React.FC<{ catId: CatId; className?: string }> = ({
  catId,
  className = 'h-10 w-10',
}) => {
  const palette: Record<CatId, { coat: string; earIn: string; cheek: string }> = {
    oren: { coat: '#F58529', earIn: '#FFB3C6', cheek: '#FFF3DE' },
    mochi: { coat: '#F8FAFC', earIn: '#FBCFE8', cheek: '#FFE4E6' },
    mewek: { coat: '#F7DFC4', earIn: '#F9A8D4', cheek: '#FFFFFF' },
    sigma: { coat: '#27272F', earIn: '#94A3B8', cheek: '#F8FAFC' },
  };
  const p = palette[catId];
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      {/* Pointed Cat Ears */}
      <path d="M11 22L8 8L20 14Z" fill={p.coat} stroke="#42200D" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M37 22L40 8L28 14Z" fill={p.coat} stroke="#42200D" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M11.5 18L10.5 11.5L17 15Z" fill={p.earIn} />
      <path d="M36.5 18L37.5 11.5L31 15Z" fill={p.earIn} />
      {/* Chubby Cat Head */}
      <ellipse cx="24" cy="27" rx="16.5" ry="13.5" fill={p.coat} stroke="#42200D" strokeWidth="2.6" />
      {/* Muzzle Cheeks */}
      <ellipse cx="20.5" cy="31" rx="4.2" ry="3.2" fill={p.cheek} />
      <ellipse cx="27.5" cy="31" rx="4.2" ry="3.2" fill={p.cheek} />
      {/* Pink Nose */}
      <polygon points="24,30.5 22,28 26,28" fill="#FF8FAB" />
      {/* Eyes / Aviator Shades */}
      {catId === 'sigma' ? (
        <>
          <rect x="11" y="21" width="11" height="6.5" rx="2" fill="#09090B" stroke="#FACC15" strokeWidth="1.8" />
          <rect x="26" y="21" width="11" height="6.5" rx="2" fill="#09090B" stroke="#FACC15" strokeWidth="1.8" />
          <path d="M22 23.5H26" stroke="#FACC15" strokeWidth="2" />
        </>
      ) : (
        <>
          <circle cx="17.5" cy="24.5" r="2.7" fill="#231610" />
          <circle cx="30.5" cy="24.5" r="2.7" fill="#231610" />
          <circle cx="18.3" cy="23.6" r="0.9" fill="#FFFFFF" />
          <circle cx="31.3" cy="23.6" r="0.9" fill="#FFFFFF" />
        </>
      )}
      {/* Crycat Teardrops */}
      {catId === 'mewek' && (
        <>
          <circle cx="15" cy="29.5" r="2.2" fill="#38BDF8" />
          <circle cx="33" cy="29.5" r="2.2" fill="#38BDF8" />
        </>
      )}
    </svg>
  );
};

export const WeaponIcon: React.FC<{ id: WeaponId; className?: string }> = ({
  id,
  className = 'h-9 w-9',
}) => {
  switch (id) {
    case 'tuna_spit':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path
            d="M8 24C12 14 25 13 33 19.5L41 14V34L33 28.5C25 35 12 34 8 24Z"
            fill="#38BDF8"
            stroke="#083D63"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M20 15L25 9L28 16Z" fill="#FDE047" stroke="#083D63" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="16.5" cy="22.5" r="2.6" fill="#FFFFFF" stroke="#083D63" strokeWidth="1.8" />
          <path d="M22 20C25 22 25 26 22 28" stroke="#0284C7" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'yarn_orbit':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <circle cx="24" cy="24" r="15" fill="#F472B6" stroke="#5C0C36" strokeWidth="3" />
          <path d="M12 18C18 14 28 15 36 22" stroke="#FCE7F3" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10 25C18 22 28 24 35 31" stroke="#BE185D" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M18 11C22 18 20 29 14 35" stroke="#BE185D" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M35 34C39 36 42 35 43 32" stroke="#F472B6" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'mini_kittens':
      return <PawIcon className={className} />;
    case 'cardboard_drop':
      return <MysteryBoxIcon className={className} />;
    case 'thunder_meow':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path
            d="M27 5L11 26H23L19 43L37 21H25L27 5Z"
            fill="#FDE047"
            stroke="#5C2706"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M24 11L16 23H22" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'zoomies_boost':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path
            d="M8 20H32C36 20 38 17 38 14C38 11 35 9 32 9C29.5 9 28 10.5 27.5 12"
            stroke="#22C55E"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M6 27H38C41 27 43 29.5 43 32.5C43 35.5 40.5 38 37.5 38C35 38 33.5 36.5 33 35"
            stroke="#16A34A"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path d="M12 34H25" stroke="#86EFAC" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'chonky_heart':
      return <HeartIcon className={className} />;
    case 'fish_magnet':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none">
          <path
            d="M12 10V25C12 32 17.5 37 24 37C30.5 37 36 32 36 25V10H29V25C29 28 26.8 30 24 30C21.2 30 19 28 19 25V10H12Z"
            fill="#EF4444"
            stroke="#5C1010"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x="12" y="10" width="7" height="7" fill="#E2E8F0" stroke="#5C1010" strokeWidth="2.6" />
          <rect x="29" y="10" width="7" height="7" fill="#E2E8F0" stroke="#5C1010" strokeWidth="2.6" />
        </svg>
      );
  }
};
