import { Sun, Moon, Eye, Key, LogOut, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface HeaderProps {
  isAdminLogged: boolean;
  onAdminClick: () => void;
  onLogoutClick: () => void;
  onAccessibilityClick: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
}

export default function Header({
  isAdminLogged,
  onAdminClick,
  onLogoutClick,
  onAccessibilityClick,
  darkMode,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="p-6 rounded-3xl bg-white dark:bg-[#141417]/85 border border-neutral-200/50 dark:border-white/5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-2xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-black tracking-tight text-neutral-800 dark:text-white flex items-center gap-1.5 leading-none">
            FlowPublish
          </h1>
          <p className="text-[10px] sm:text-xs text-neutral-400 dark:text-slate-400 font-semibold tracking-wide uppercase mt-1">
            Acessibilidade & Design Inclusivo
          </p>
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-2">
        <button
          onClick={onAccessibilityClick}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 transition cursor-pointer"
          aria-label="Opções de Acessibilidade"
        >
          <Eye className="w-4 h-4" />
          <span>Acessibilidade</span>
        </button>

        <button
          onClick={onToggleTheme}
          className="p-2 py-2 rounded-xl text-neutral-500 hover:text-neutral-700 dark:text-slate-400 dark:hover:text-white bg-neutral-100 dark:bg-slate-800 transition cursor-pointer"
          aria-label="Alternar tema escuro/claro"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {isAdminLogged ? (
          <button
            onClick={onLogoutClick}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair ADM</span>
          </button>
        ) : (
          <button
            onClick={onAdminClick}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-neutral-100 hover:bg-neutral-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-neutral-600 dark:text-slate-300 transition cursor-pointer"
          >
            <Key className="w-4 h-4" />
            <span>Área ADM</span>
          </button>
        )}
      </div>
    </header>
  );
}
