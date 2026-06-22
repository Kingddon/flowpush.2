import React, { useState } from 'react';
import { Heart, MessageSquare, Share2, Trash2, Edit3, Send, Calendar, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { Post } from '../types';

interface PostCardProps {
  key?: React.Key | number;
  post: Post;
  isAdminLogged: boolean;
  isLiked: boolean;
  onDelete: (id: number) => void;
  onLike: (id: number) => void;
  onEdit: (post: Post) => void;
  onAddComment: (postId: number, author: string, text: string) => void;
  onTriggerToast: (msg: string) => void;
}

export default function PostCard({
  post,
  isAdminLogged,
  isLiked,
  onDelete,
  onLike,
  onEdit,
  onAddComment,
  onTriggerToast,
}: PostCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [comAuthor, setComAuthor] = useState('');
  const [comText, setComText] = useState('');

  // Local helper to copy direct post link to clipboard
  const handleShare = () => {
    const rawUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${rawUrl}?post=${post.id}`;
    navigator.clipboard.writeText(shareUrl)
      .then(() => {
        onTriggerToast('🔗 Link direto copiado! Compartilhe onde desejar.');
      })
      .catch(() => {
        onTriggerToast('❌ Falha ao copiar link de divulgação.');
      });
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comAuthor.trim() || !comText.trim()) return;
    onAddComment(post.id, comAuthor.trim(), comText.trim());
    setComAuthor('');
    setComText('');
  };

  // Processor for YouTube or mp4 video links
  const renderVideoLayer = (url: string) => {
    if (!url) return null;

    // Checks for YouTube structures
    const isYouTube = url.includes('youtube.com') || url.includes('youtu.be');
    if (isYouTube) {
      let videoId = '';
      if (url.includes('v=')) {
        videoId = url.split('v=')[1]?.split('&')[0] || '';
      } else if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1]?.split('?')[0] || '';
      } else if (url.includes('embed/')) {
        videoId = url.split('embed/')[1]?.split('?')[0] || '';
      }

      if (videoId) {
        return (
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-inner border border-neutral-200/40 dark:border-white/5">
            <iframe
              src={`https://www.youtube.com/embed/${videoId}`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full"
            ></iframe>
          </div>
        );
      }
    }

    // Handles native MP4 raw files
    return (
      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-inner border border-neutral-200/40 dark:border-white/5">
        <video
          src={url}
          controls
          className="absolute inset-0 w-full h-full object-cover"
          poster="https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=400&q=80"
        >
          Seu navegador não suporta a tag de vídeo nativa.
        </video>
      </div>
    );
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      data-id={post.id}
      className="post-card p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#141417]/85 border border-neutral-200/50 dark:border-white/5 shadow-sm space-y-4 hover:shadow-md transition-shadow duration-300"
    >
      {/* Post Header with Date & Action Buttons */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold text-neutral-400 dark:text-slate-400 tracking-wider">
          <Calendar className="w-3.5 h-3.5" />
          <span>{post.timestamp}</span>
        </div>

        {isAdminLogged && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onEdit(post)}
              className="p-2 rounded-xl text-indigo-500 hover:text-indigo-600 bg-indigo-500/5 hover:bg-indigo-500/10 cursor-pointer transition border border-indigo-500/10"
              aria-label="Editar publicação"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(post.id)}
              className="p-2 rounded-xl text-rose-500 hover:text-rose-600 bg-rose-500/5 hover:bg-rose-500/10 cursor-pointer transition border border-rose-500/10"
              aria-label="Deletar publicação"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Title & Body content */}
      <div className="space-y-2">
        <h3 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-800 dark:text-white leading-normal">
          {post.title}
        </h3>
        <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
          {post.content}
        </p>
      </div>

      {/* Image Media asset */}
      {post.imageUrl && (
        <div className="rounded-2xl overflow-hidden max-h-[360px] border border-neutral-200/40 dark:border-white/5 shadow-sm">
          <img
            src={post.imageUrl}
            alt={post.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover select-none"
          />
        </div>
      )}

      {/* Video Media asset */}
      {post.videoUrl && renderVideoLayer(post.videoUrl)}

      {/* Interactive Footer controls */}
      <div className="flex items-center justify-between border-t border-neutral-100 dark:border-white/5 pt-4.5">
        <div className="flex items-center gap-2">
          {/* Like controls */}
          <button
            onClick={() => onLike(post.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer select-none ${
              isLiked
                ? 'bg-rose-500/10 text-rose-500 border border-rose-500/10'
                : 'bg-neutral-50 hover:bg-neutral-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 text-neutral-500 dark:text-slate-400 border border-neutral-200/30 dark:border-white/5'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            <span>{post.likes}</span>
          </button>

          {/* Comments toggle bar */}
          <button
            onClick={() => setShowComments(!showComments)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer select-none ${
              showComments
                ? 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/10'
                : 'bg-neutral-50 hover:bg-neutral-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 text-neutral-500 dark:text-slate-400 border border-neutral-200/30 dark:border-white/5'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Comentários ({post.comments ? post.comments.length : 0})</span>
          </button>
        </div>

        {/* Global Share option */}
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-neutral-50 hover:bg-neutral-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 text-neutral-500 dark:text-slate-400 border border-neutral-200/30 dark:border-white/5 cursor-pointer transition"
          aria-label="Compartilhar publicação"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Divulgar</span>
        </button>
      </div>

      {/* Dynamic Comment Section layout */}
      {showComments && (
        <div className="border-t border-neutral-100 dark:border-white/5 pt-4 space-y-4">
          {/* List of comments */}
          {post.comments && post.comments.length > 0 ? (
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {post.comments.map((comment) => (
                <div
                  key={comment.id}
                  className="p-3 rounded-2xl bg-neutral-50/50 dark:bg-slate-900/60 border border-neutral-200/20 dark:border-white/5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-neutral-400 dark:text-slate-400">
                    <span className="text-neutral-700 dark:text-slate-200">{comment.author}</span>
                    <span>{comment.timestamp}</span>
                  </div>
                  <p className="text-neutral-600 dark:text-slate-300 leading-relaxed font-sans mt-1">
                    {comment.text}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-[11px] text-neutral-400 dark:text-slate-400 tracking-wide select-none py-1.5">
              Nenhum comentário publicado. Torne-se o primeiro a opinar!
            </p>
          )}

          {/* New comment publisher form */}
          <form onSubmit={handleCommentSubmit} className="space-y-2.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={comAuthor}
                onChange={(e) => setComAuthor(e.target.value)}
                placeholder="Seu nome"
                className="col-span-1 px-3 py-2 border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
              />
              <input
                type="text"
                required
                value={comText}
                onChange={(e) => setComText(e.target.value)}
                placeholder="Adicione um comentário construtivo..."
                className="col-span-1 md:col-span-2 px-3 py-2 border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Send className="w-3 h-3" />
                <span>Comentar</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </motion.article>
  );
}
