import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Info } from 'lucide-react';

interface ToastProps {
  message: string;
  onClose: () => void;
}

export default function Toast({ message, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4500);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      transition={{ type: 'spring', stiffness: 260, damping: 25 }}
      className="fixed bottom-6 right-6 z-[100] max-w-sm w-auto px-4.5 py-3 rounded-2xl bg-[#141417] text-white border border-white/10 shadow-2xl flex items-center gap-3"
    >
      <div className="h-7 w-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center flex-shrink-0 border border-indigo-500/10">
        <Sparkles className="w-4 h-4 animate-pulse" />
      </div>
      <p className="text-xs font-bold leading-normal text-neutral-200">
        {message}
      </p>
    </motion.div>
  );
}
