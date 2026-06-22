import React, { useState } from 'react';
import { Feather, Image, Video, ShieldAlert, LogOut, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface AdminPanelProps {
  onPublish: (title: string, content: string, imageUrl: string, videoUrl: string) => void;
  onLogout: () => void;
}

export default function AdminPanel({ onPublish, onLogout }: AdminPanelProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;
    onPublish(title, content, imageUrl, videoUrl);
    // Limpar formulário
    setTitle('');
    setContent('');
    setImageUrl('');
    setVideoUrl('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="p-6 md:p-8 rounded-3xl bg-white dark:bg-[#141417]/90 border border-neutral-200/50 dark:border-white/5 shadow-sm space-y-6"
    >
      <div className="flex items-center justify-between border-b border-neutral-100 dark:border-white/5 pb-4.5">
        <div>
          <h2 className="text-lg font-black tracking-tight text-neutral-800 dark:text-white flex items-center gap-2">
            <Feather className="w-5 h-5 text-indigo-500" />
            <span>Compartilhar Nova Publicação</span>
          </h2>
          <p className="text-xs text-neutral-400 dark:text-slate-400 font-semibold uppercase mt-1">
            Painel de Controle Editorial
          </p>
        </div>

        <button
          onClick={onLogout}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-500 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/10 rounded-xl transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Encerrar Sessão</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Título */}
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 uppercase tracking-wider px-1">
            Título da Publicação
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Guia de Cores de Acessibilidade na Web"
            className="w-full px-4 py-3 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>

        {/* Conteúdo */}
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 uppercase tracking-wider px-1">
            Corpo Editorial / Artigo
          </label>
          <textarea
            required
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Escreva a lição de inclusão aqui. Esse editor suporta espaçamentos, tópicos e formatações básicas..."
            className="w-full px-4 py-3 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/15 resize-none leading-relaxed"
          ></textarea>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* URL da Imagem */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 uppercase tracking-wider px-1 flex items-center gap-1.5">
              <Image className="w-3.5 h-3.5 text-neutral-400" />
              <span>URL de Imagem Ilustrativa (Opcional)</span>
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/photo-..."
              className="w-full px-4 py-3 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          {/* URL do Vídeo */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 uppercase tracking-wider px-1 flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-neutral-400" />
              <span>URL de Vídeo Directo MP4 / YouTube (Opcional)</span>
            </label>
            <input
              type="text"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Ex: https://www.youtube.com/watch?v=... ou .mp4"
              className="w-full px-4 py-3 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-lg shadow-indigo-500/15 cursor-pointer transition flex items-center justify-center gap-2"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Post</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}
