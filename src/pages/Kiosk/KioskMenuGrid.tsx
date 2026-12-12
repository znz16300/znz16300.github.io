// Сітка кнопок меню кіоску — спільна для Kiosk (kiosk.tsx) і UniversalKiosk.
// Уся адаптивність — у kiosk-menu.css (container queries), без перевірок ширини в JS.
import type { CSSProperties } from 'react';
/** Мінімальний тип кнопки — підходить і для kiosk_data.tsx, і для kiosk-types.ts */
interface KioskButton {
  label: string;
  link: string;
  color?: string;
  image?: string;
  disabled?: boolean;
}
import './kiosk-menu.css';

const COLORS: Record<string, string> = {
  blue: 'from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700',
  purple: 'from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700',
  green: 'from-green-500 to-green-600 hover:from-green-600 hover:to-green-700',
  orange: 'from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700',
  red: 'from-red-500 to-red-600 hover:from-red-600 hover:to-red-700',
  teal: 'from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700',
  indigo: 'from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700',
  pink: 'from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700',
  yellow: 'from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700',
};

const buttonColor = (color?: string, disabled?: boolean) =>
  disabled ? 'from-gray-600 to-gray-700' : COLORS[color || 'blue'] || COLORS.blue;

interface KioskMenuGridProps {
  buttons: KioskButton[];
  onSelect: (link: string, disabled?: boolean) => void;
  busy?: boolean;
  /** Максимум кнопок на екрані */
  max?: number;
}

export function KioskMenuGrid({ buttons, onSelect, busy, max = 12 }: KioskMenuGridProps) {
  const items = buttons.slice(0, max);
  const n = Math.max(items.length, 1);
  // Кількість рядків для 2, 4 і 6 колонок — CSS обирає потрібну залежно від екрана
  const style = {
    '--rows-2': Math.ceil(n / 2),
    '--rows-4': Math.ceil(n / 4),
    '--rows-6': Math.ceil(n / 6),
  } as CSSProperties;

  return (
    <div className="kiosk-grid" style={style}>
      {items.map((btn, idx) => (
        <button
          key={idx}
          type="button"
          onClick={() => onSelect(btn.link, btn.disabled)}
          disabled={busy || btn.disabled}
          aria-label={btn.disabled ? `${btn.label} (скоро)` : btn.label}
          className={`kiosk-tile bg-gradient-to-br shadow-xl transition-all duration-200 ${buttonColor(btn.color, btn.disabled)} ${
            btn.disabled
              ? 'cursor-not-allowed opacity-50'
              : 'hover:scale-[1.03] hover:shadow-2xl active:scale-95'
          }`}
        >
          {btn.disabled && <span className="kiosk-tile__badge">Скоро</span>}
          <span className="kiosk-tile__body">
            {btn.image?.trim() && (
              <span className={`kiosk-tile__icon ${btn.disabled ? 'opacity-60' : ''}`} aria-hidden>
                {btn.image.startsWith('http') || btn.image.startsWith('/') ? (
                  <img src={btn.image} alt="" loading="lazy" decoding="async" className="no-dim" />
                ) : (
                  btn.image.trim()
                )}
              </span>
            )}
            <span className={`kiosk-tile__label ${btn.disabled ? 'opacity-80' : ''}`}>
              {btn.label}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
