// kiosk.tsx - адаптивний компонент з підтримкою мобільних пристроїв

import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { KioskProps } from './kiosk_data';
import { KioskMenuGrid } from './KioskMenuGrid';

type SlideDirection = '' | 'left' | 'right' | 'down';

export const Kiosk: React.FC<KioskProps> = ({ config }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [slideDirection, setSlideDirection] = useState<SlideDirection>('');
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  const handleButtonClick = (link: string, disabled?: boolean): void => {
    if (isAnimating || disabled) return;
    
    setSlideDirection('left');
    setIsAnimating(true);
    
    setTimeout(() => {
      navigate(link);
      setSlideDirection('');
      setIsAnimating(false);
    }, 400);
  };

  const handleBack = (): void => {
    if (isAnimating) return;
    
    setSlideDirection('right');
    setIsAnimating(true);
    
    setTimeout(() => {
      navigate(-1);
      setSlideDirection('');
      setIsAnimating(false);
    }, 400);
  };

  const handleHome = (): void => {
    if (isAnimating) return;
    
    setSlideDirection('down');
    setIsAnimating(true);
    
    setTimeout(() => {
      navigate('/mainmenu');
      setSlideDirection('');
      setIsAnimating(false);
    }, 400);
  };

  const getSlideClass = (): string => {
    if (!slideDirection) return '';
    
    const animations: Record<Exclude<SlideDirection, ''>, string> = {
      left: '-translate-x-full',
      right: 'translate-x-full',
      down: 'translate-y-full'
    };
    
    return animations[slideDirection] || '';
  };

  const isHomePage = location.pathname === '/mainmenu';

  return (
    <div className="kiosk-screen w-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col overflow-hidden">
      {/* Header */}
      <div className={`kiosk-header bg-gradient-to-r from-blue-900/50 to-purple-900/50 backdrop-blur-sm`}>
        {config.title && (
          <h1 className="kiosk-header__title text-center font-bold text-white">
            {config.title}
          </h1>
        )}
        <p className="kiosk-header__subtitle text-center text-blue-200">
          Інформаційний кіоск ліцею
        </p>
      </div>

      {/* Main Content */}
      <div className="kiosk-main min-h-0 flex-1 overflow-hidden">
        {config.type === 'menu' && config.buttons ? (
          <div 
            className={`h-full transition-transform duration-400 ease-in-out ${getSlideClass()}`}
          >
            {/* Адаптивна сітка: 2x6 на мобільних, 4x3 на десктопі */}
            <KioskMenuGrid buttons={config.buttons} onSelect={handleButtonClick} busy={isAnimating} />
          </div>
        ) : config.type === 'iframe' && config.url ? (
          <div className="h-full bg-white rounded-2xl shadow-2xl overflow-hidden">
            <iframe
              src={config.url}
              className="w-full h-full border-0"
              title={config.title || 'External Content'}
              sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
            />
          </div>
        ) : null}
      </div>

      {/* Bottom Navigation */}
      <div className="kiosk-footer flex items-center justify-between gap-2">
        <button
          onClick={handleBack}
          aria-label="Назад"
          disabled={isAnimating}
          className={`bg-gray-700 hover:bg-gray-600 active:bg-gray-600 text-white 
                   kiosk-nav-btn rounded-xl 
                   shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200
                   flex items-center gap-2 font-semibold disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <svg aria-hidden fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="kiosk-nav-btn__text">Назад</span>
        </button>
        
        {!isHomePage && (
          <button
            onClick={handleHome}
            aria-label="Головне меню"
            disabled={isAnimating}
            className={`bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 active:from-purple-800 active:to-purple-900
                     text-white kiosk-nav-btn rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95
                     transition-all duration-200 flex items-center gap-2 font-semibold 
                     disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <svg aria-hidden fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span className="kiosk-nav-btn__text">Головне меню</span>
          </button>
        )}
      </div>
    </div>
  );
};
