import React from 'react';
import { X, Type, Eye, ShieldAlert, Sparkles, Check, Palette } from 'lucide-react';
import { motion } from 'motion/react';
import { AccessibilitySettings, FontSize, ColorBlindMode } from '../types';

interface AccessibilityMenuProps {
  accessibility: AccessibilitySettings;
  setAccessibility: React.Dispatch<React.SetStateAction<AccessibilitySettings>>;
  onClose: () => void;
}

export default function AccessibilityMenu({
  accessibility,
  setAccessibility,
  onClose,
}: AccessibilityMenuProps) {
  
  const handleSizeChange = (size: FontSize) => {
    setAccessibility((prev) => ({ ...prev, fontSize: size }));
  };

  const handleColorBlindChange = (mode: ColorBlindMode) => {
    setAccessibility((prev) => ({ ...prev, colorBlindMode: mode }));
  };

  const handleThemeChange = (theme: 'default' | 'sepia' | 'lightgreen') => {
    setAccessibility((prev) => ({ ...prev, colorTheme: theme }));
  };

  const toggleHighContrast = () => {
    setAccessibility((prev) => ({ ...prev, highContrast: !prev.highContrast }));
  };

  const toggleDyslexiaFont = () => {
    setAccessibility((prev) => ({ ...prev, dyslexiaFont: !prev.dyslexiaFont }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-hidden">
      {/* Background Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-neutral-950/60 backdrop-blur-md"
      />

      {/* Content Card with strict viewport center containment and responsive height */}
      <motion.div
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, y: 12, opacity: 0 }}
        transition={{ type: 'spring', duration: 0.45, bounce: 0.12 }}
        className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-neutral-200 dark:border-slate-800 shadow-2xl rounded-3xl p-5 sm:p-6 md:p-8 flex flex-col max-h-[85vh] sm:max-h-[90vh] z-10"
        role="dialog"
        aria-modal="true"
        aria-labelledby="accessibility-menu-title"
      >
        {/* Header - Fixed/Non-scrollable */}
        <div className="flex items-center justify-between border-b border-neutral-150 dark:border-slate-800 pb-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg">
              <Eye className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h2 id="accessibility-menu-title" className="text-base sm:text-lg font-extrabold text-neutral-800 dark:text-white">
              Acessibilidade & Design
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-slate-200 hover:bg-neutral-100 dark:hover:bg-slate-800 cursor-pointer transition-all active:scale-95"
            aria-label="Minimizar opções"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Scrollable Body Container */}
        <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1 -mr-1 scrollbar-thin scrollbar-thumb-neutral-250 dark:scrollbar-thumb-slate-800">
          
          {/* 1. Tamanho da Fonte */}
          <div className="space-y-2.5">
            <label className="text-[11px] font-extrabold text-neutral-400 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-indigo-500" />
              <span>Escala de Tipografia</span>
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { key: 'small', label: 'Pequena' },
                { key: 'normal', label: 'Padrão' },
                { key: 'large', label: 'Grande' },
                { key: 'xlarge', label: 'Extra G.' }
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => handleSizeChange(key as FontSize)}
                  className={`py-2 px-1 text-[11px] font-bold rounded-xl border transition-all duration-200 cursor-pointer text-center ${
                    accessibility.fontSize === key
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-500/20'
                      : 'bg-neutral-50 dark:bg-slate-950 border-neutral-200 dark:border-slate-800/80 text-neutral-600 dark:text-slate-400 hover:bg-neutral-100 hover:border-neutral-350 dark:hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Tema de Cores Confortáveis */}
          <div className="space-y-2.5">
            <label className="text-[11px] font-extrabold text-neutral-400 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-teal-500" />
              <span>Fundo & Conforto Visual</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'default', label: 'Padrão', previewClass: 'bg-slate-50 dark:bg-[#002B36] border-neutral-350 dark:border-[#333333]' },
                { id: 'sepia', label: 'Sépia', previewClass: 'bg-[#f7f3e8] border-[#dfd4bd]' },
                { id: 'lightgreen', label: 'Verde', previewClass: 'bg-[#f3f6f0] border-[#d6decb]' },
              ].map(({ id, label, previewClass }) => (
                <button
                  key={id}
                  onClick={() => handleThemeChange(id as 'default' | 'sepia' | 'lightgreen')}
                  className={`py-2.5 px-2 border rounded-xl transition-all duration-200 flex flex-col items-center justify-between gap-1.5 cursor-pointer hover:scale-[1.02] active:scale-95 duration-150 ${
                    accessibility.colorTheme === id || (!accessibility.colorTheme && id === 'default')
                      ? 'bg-indigo-50 border-indigo-500 dark:bg-indigo-950/25 text-indigo-700 dark:text-indigo-400 shadow-sm font-extrabold'
                      : 'bg-neutral-50 dark:bg-slate-950 border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-slate-400 font-bold'
                  }`}
                >
                  <div className={`w-10 h-4 rounded-md border ${previewClass}`} />
                  <span className="text-[11px] whitespace-nowrap">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Filtros de Daltonismo */}
          <div className="space-y-2.5">
            <label className="text-[11px] font-extrabold text-neutral-400 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              <span>Filtro de Daltonismo</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { mode: 'none', label: 'Sem Filtro' },
                { mode: 'deuteranopia', label: 'Deuteranopia (Verde)' },
                { mode: 'protanopia', label: 'Protanopia (Red)' },
                { mode: 'tritanopia', label: 'Tritanopia (Azul)' },
              ].map(({ mode, label }) => (
                <button
                  key={mode}
                  onClick={() => handleColorBlindChange(mode as ColorBlindMode)}
                  className={`py-2 px-2.5 text-left text-[11.5px] font-bold rounded-xl border transition-all duration-200 flex items-center justify-between cursor-pointer ${
                    accessibility.colorBlindMode === mode
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                      : 'bg-neutral-50 dark:bg-slate-950 border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-slate-400 hover:bg-neutral-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  {accessibility.colorBlindMode === mode && <Check className="w-3.5 h-3.5 ml-1 flex-shrink-0 text-white" />}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Interruptores Booleanos Adicionais */}
          <div className="space-y-2.5">
            <label className="text-[11px] font-extrabold text-neutral-400 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-500" />
              <span>Ajustes Adicionais</span>
            </label>

            <div className="space-y-1.5">
              {/* Alto Contraste */}
              <button
                onClick={toggleHighContrast}
                className={`w-full py-2 px-3 rounded-xl border transition-all duration-200 flex items-center justify-between cursor-pointer text-left ${
                  accessibility.highContrast
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                    : 'bg-neutral-50 dark:bg-slate-950 border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-slate-400 hover:bg-neutral-100 dark:hover:bg-slate-800'
                }`}
              >
                <div>
                  <span className="block text-xs font-bold">Alto Contraste</span>
                  <span className={`block text-[9.5px] leading-tight mt-0.5 ${accessibility.highContrast ? 'text-indigo-200' : 'text-neutral-400 dark:text-slate-500'}`}>
                    Maior distinção visual entre elementos
                  </span>
                </div>
                <div className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-200 flex items-center shrink-0 ml-4 ${accessibility.highContrast ? 'bg-indigo-900 justify-end' : 'bg-neutral-300 dark:bg-slate-800 justify-start'}`}>
                  <div className="w-3.5 h-3.5 rounded-full bg-white shadow-sm" />
                </div>
              </button>

              {/* Fonte Dislexia */}
              <button
                onClick={toggleDyslexiaFont}
                className={`w-full py-2 px-3 rounded-xl border transition-all duration-200 flex items-center justify-between cursor-pointer text-left ${
                  accessibility.dyslexiaFont
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                    : 'bg-neutral-50 dark:bg-slate-950 border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-slate-400 hover:bg-neutral-100 dark:hover:bg-slate-800'
                }`}
              >
                <div>
                  <span className="block text-xs font-bold">Fonte Para Dislexia</span>
                  <span className={`block text-[9.5px] font-sans leading-tight mt-0.5 ${accessibility.dyslexiaFont ? 'text-indigo-200' : 'text-neutral-400 dark:text-slate-500'}`}>
                    Espaçamento e tipografia focados em leitura
                  </span>
                </div>
                <div className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-200 flex items-center shrink-0 ml-4 ${accessibility.dyslexiaFont ? 'bg-indigo-900 justify-end' : 'bg-neutral-300 dark:bg-slate-800 justify-start'}`}>
                  <div className="w-3.5 h-3.5 rounded-full bg-white shadow-sm" />
                </div>
              </button>
            </div>
          </div>

        </div>

        {/* Footer info - Fixed/Non-scrollable */}
        <div className="pt-3 border-t border-neutral-150 dark:border-slate-800 flex-shrink-0 text-[10.5px] text-neutral-500 dark:text-slate-400 leading-normal bg-neutral-50/20 dark:bg-slate-950/20 p-2.5 rounded-xl">
          ℹ️ Os filtros e temas ajustam fontes, focos e paletas em tempo real no seu navegador para proporcionar maior inclusão e conforto. Os ajustes são salvos para as próximas visitas.
        </div>
      </motion.div>
    </div>
  );
}

