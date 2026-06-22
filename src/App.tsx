import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Feather,
  Newspaper,
  Shield,
  Key,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { Post, AccessibilitySettings, FontSize, ColorBlindMode } from './types';
import Header from './components/Header';
import AccessibilityMenu from './components/AccessibilityMenu';
import AdminPanel from './components/AdminPanel';
import PostCard from './components/PostCard';
import Toast from './components/Toast';

export default function App() {
  // 1. Identificador Único do Utilizador para Gostos Persistentes
  const [userId] = useState<string>(() => {
    let localUid = localStorage.getItem('flow_user_id');
    if (!localUid) {
      localUid = 'user_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now();
      localStorage.setItem('flow_user_id', localUid);
    }
    return localUid;
  });

  // 2. Estados de Dados
  const [posts, setPosts] = useState<Post[]>([]);
  const [isAdminLogged, setIsAdminLogged] = useState<boolean>(() => {
    return localStorage.getItem('flow_admin_logged') === 'true';
  });

  // 3. Estados de Abas e Modais Activos
  const [currentTab, setCurrentTab] = useState<'posts' | 'admin'>('posts');
  const [showAccessibility, setShowAccessibility] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');

  // 4. Estados para Controle de Edição e Deleção
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [postToDelete, setPostToDelete] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editVideoUrl, setEditVideoUrl] = useState('');

  // 5. Definições de Acessibilidade
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(() => {
    const stored = localStorage.getItem('flow_accessibility');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return {
          fontSize: parsed.fontSize || 'normal',
          highContrast: !!parsed.highContrast,
          dyslexiaFont: !!parsed.dyslexiaFont,
          colorBlindMode: parsed.colorBlindMode || 'none',
          colorTheme: parsed.colorTheme || 'default',
        };
      } catch {
        // Fallback por defeito
      }
    }
    return {
      fontSize: 'normal',
      highContrast: false,
      dyslexiaFont: false,
      colorBlindMode: 'none',
      colorTheme: 'default',
    };
  });

  // 6. Estado do Tema Escuro/Claro
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const stored = localStorage.getItem('flow_theme');
    if (stored) {
      return stored === 'dark';
    }
    return true; // Prefere modo escuro por defeito
  });

  // 7. Estado do Toast Global
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Carregar publicações inicialmente da API
  useEffect(() => {
    fetch('/api/posts')
      .then((res) => {
        if (!res.ok) throw new Error('Erro ao carregar publicações');
        return res.json();
      })
      .then((data) => setPosts(data))
      .catch((err) => {
        console.error(err);
        triggerToast('⚠️ Conexão offline ou erro de sincronização.');
      });

    // Auto-verify auth session token on startup if flow_admin_token is stored
    const token = localStorage.getItem('flow_admin_token');
    if (token) {
      fetch('/api/auth/verify', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
        .then((res) => {
          if (!res.ok) {
            throw new Error('Sessão expirada');
          }
          return res.json();
        })
        .then((data) => {
          if (data.success && data.user?.role === 'admin') {
            setIsAdminLogged(true);
          } else {
            setIsAdminLogged(false);
            localStorage.removeItem('flow_admin_token');
            localStorage.setItem('flow_admin_logged', 'false');
            triggerToast('⚠️ Sessão expirada. Por favor, faça login novamente.');
          }
        })
        .catch(() => {
          setIsAdminLogged(false);
          localStorage.removeItem('flow_admin_token');
          localStorage.setItem('flow_admin_logged', 'false');
        });
    } else {
      setIsAdminLogged(false);
      localStorage.setItem('flow_admin_logged', 'false');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('flow_admin_logged', String(isAdminLogged));
  }, [isAdminLogged]);

  useEffect(() => {
    localStorage.setItem('flow_accessibility', JSON.stringify(accessibility));
    
    // Synchronize accessibility styles directly to the HTML tag to scale Tailwind rem-units proportionally
    const htmlEl = document.documentElement;
    
    // Reset font size classes
    htmlEl.classList.remove('font-size-small', 'font-size-normal', 'font-size-large', 'font-size-xlarge');
    htmlEl.classList.add(`font-size-${accessibility.fontSize}`);

    // Dyslexia font helper
    if (accessibility.dyslexiaFont) {
      htmlEl.classList.add('dyslexia-reader');
    } else {
      htmlEl.classList.remove('dyslexia-reader');
    }

    // High contrast mode helper
    if (accessibility.highContrast) {
      htmlEl.classList.add('high-contrast-mode');
    } else {
      htmlEl.classList.remove('high-contrast-mode');
    }

    // Color theme helper
    htmlEl.classList.remove('color-theme-sepia', 'color-theme-lightgreen');
    if (accessibility.colorTheme === 'sepia') {
      htmlEl.classList.add('color-theme-sepia');
    } else if (accessibility.colorTheme === 'lightgreen') {
      htmlEl.classList.add('color-theme-lightgreen');
    }
  }, [accessibility]);

  useEffect(() => {
    localStorage.setItem('flow_theme', darkMode ? 'dark' : 'light');
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Gestor de Deep-linking (Focar num Post específico via URL)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const postIdStr = urlParams.get('post');
    if (postIdStr) {
      const postId = parseInt(postIdStr, 10);
      if (!isNaN(postId)) {
        setTimeout(() => {
          const targetCard = document.querySelector(`[data-id="${postId}"]`);
          if (targetCard) {
            targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            targetCard.classList.add('ring-4', 'ring-indigo-505/55', 'scale-[1.01]');
            triggerToast(`📌 Exibindo post em destaque solicitado!`);
            setTimeout(() => {
              targetCard.classList.remove('ring-4', 'ring-indigo-505/55', 'scale-[1.01]');
            }, 3000);
          }
        }, 800);
      }
    }
  }, [posts]);

  const triggerToast = (msg: string) => {
    setToastMessage(null);
    setTimeout(() => {
      setToastMessage(msg);
    }, 50);
  };

  const toggleTheme = () => {
    setDarkMode(!darkMode);
    triggerToast(`Modo ${!darkMode ? 'Escuro' : 'Claro'} ativado!`);
  };

  // Autenticação do Admin integrada com o Supabase Backend
  const handleAdminAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');

    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    })
      .then(async (res) => {
        if (!res.ok) {
          let errorMsg = 'Credenciais inválidas.';
          try {
            const data = await res.json();
            errorMsg = data.error || errorMsg;
          } catch (_) {}
          throw new Error(errorMsg);
        }
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          if (data.token) {
            localStorage.setItem('flow_admin_token', data.token);
          }
          setIsAdminLogged(true);
          setShowAdminLogin(false);
          setAdminEmail('');
          setAdminPassword('');
          setAdminError('');
          triggerToast('👑 Autenticado via Supabase com sucesso!');
        }
      })
      .catch((err) => {
        console.error(err);
        setAdminError(err.message || 'Erro ao conectar com o sistema de autenticação.');
      });
  };

  const handleAdminLogout = () => {
    const token = localStorage.getItem('flow_admin_token');
    
    fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).finally(() => {
      setIsAdminLogged(false);
      localStorage.removeItem('flow_admin_token');
      setCurrentTab('posts');
      triggerToast('Modo administrador encerrado com sucesso.');
    });
  };

  // Acção de Gosto (Like)
  const handleLike = (id: number) => {
    fetch(`/api/posts/${id}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Não foi possível curtir a publicação');
        return res.json();
      })
      .then((updatedPost: Post) => {
        setPosts((prev) => prev.map((post) => (post.id === id ? updatedPost : post)));
        const liked = updatedPost.likedBy?.includes(userId);
        if (liked) {
          triggerToast('💖 Adicionado às suas curtidas!');
        } else {
          triggerToast('💔 Curtida removida.');
        }
      })
      .catch((err) => {
        console.error(err);
        triggerToast('❌ Erro de conexão ao registrar curtida.');
      });
  };

  // Acção de Eliminar Post
  const handleDelete = (id: number) => {
    if (!isAdminLogged) {
      triggerToast('Apenas administradores podem apagar conteúdo.');
      return;
    }
    setPostToDelete(id);
  };

  const handleConfirmDelete = () => {
    if (postToDelete === null) return;
    const token = localStorage.getItem('flow_admin_token');
    
    fetch(`/api/posts/${postToDelete}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao deletar publicação');
        setPosts((prev) => prev.filter((p) => p.id !== postToDelete));
        triggerToast('🗑️ Post removido com sucesso.');
      })
      .catch((err) => {
        console.error(err);
        triggerToast('❌ Falha de permissão ou rede ao tentar excluir.');
      })
      .finally(() => {
        setPostToDelete(null);
      });
  };

  // Preencher o formulário e abrir o modal ao clicar em Editar
  const startEditing = (post: Post) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditContent(post.content);
    setEditImageUrl(post.imageUrl || '');
    setEditVideoUrl(post.videoUrl || '');
  };

  // Submissão da Actualização (PUT)
  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;

    const token = localStorage.getItem('flow_admin_token');

    fetch(`/api/posts/${editingPost.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ 
        title: editTitle, 
        content: editContent, 
        imageUrl: editImageUrl, 
        videoUrl: editVideoUrl 
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          let errorMsg = 'Erro ao salvar alterações';
          try {
            const data = await res.json();
            errorMsg = data.error || errorMsg;
          } catch (_) {}
          throw new Error(errorMsg);
        }
        return res.json();
      })
      .then((updatedPost: Post) => {
        setPosts((prev) => prev.map((p) => (p.id === editingPost.id ? updatedPost : p)));
        setEditingPost(null);
        triggerToast('✏️ Publicação atualizada com sucesso!');
      })
      .catch((err) => {
        console.error(err);
        triggerToast(`❌ Não foi possível editar: ${err.message}`);
      });
  };

  const handlePublish = (
    title: string,
    content: string,
    imageUrl: string,
    videoUrl: string
  ) => {
    const token = localStorage.getItem('flow_admin_token');

    fetch('/api/posts', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ title, content, imageUrl, videoUrl }),
    })
      .then(async (res) => {
        if (!res.ok) {
          let errorMsg = 'Erro ao compartilhar publicação';
          try {
            const data = await res.json();
            errorMsg = data.error || errorMsg;
          } catch (_) {}
          throw new Error(errorMsg);
        }
        return res.json();
      })
      .then((newPost: Post) => {
        setPosts((prev) => [newPost, ...prev]);
        setCurrentTab('posts');
        triggerToast('🚀 Nova publicação compartilhada com o feed!');
      })
      .catch((err) => {
        console.error(err);
        triggerToast(`❌ Não foi possível publicar: ${err.message}`);
      });
  };

  const handleAddComment = (postId: number, author: string, text: string) => {
    fetch(`/api/posts/${postId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, text }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('Erro ao publicar comentário');
        return res.json();
      })
      .then((updatedPost: Post) => {
        setPosts((prev) => prev.map((post) => (post.id === postId ? updatedPost : post)));
        triggerToast('💬 Comentário publicado!');
      })
      .catch((err) => {
        console.error(err);
        triggerToast('❌ Erro ao enviar comentário para o servidor.');
      });
  };

  // Resolver Classes de Acessibilidade do Contêiner Root (Sem Filtro SVG)
  const getRootAccessibilityClasses = () => {
    let classes = '';
    if (accessibility.fontSize === 'small') classes += ' font-size-small';
    if (accessibility.fontSize === 'large') classes += ' font-size-large';
    if (accessibility.fontSize === 'xlarge') classes += ' font-size-xlarge';

    if (accessibility.dyslexiaFont) classes += ' dyslexia-reader';
    if (accessibility.highContrast) classes += ' high-contrast-mode';

    if (accessibility.colorTheme === 'sepia') classes += ' color-theme-sepia';
    if (accessibility.colorTheme === 'lightgreen') classes += ' color-theme-lightgreen';

    return classes.trim();
  };

  // Resolver Classes de Filtro de Daltonismo para o Conteúdo Core
  const getContentFilterClasses = () => {
    if (accessibility.colorBlindMode === 'deuteranopia') return 'colorblind-deuteranopia';
    if (accessibility.colorBlindMode === 'protanopia') return 'colorblind-protanopia';
    if (accessibility.colorBlindMode === 'tritanopia') return 'colorblind-tritanopia';
    return '';
  };

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-[#002B36] text-[#333333] dark:text-[#839496] transition-colors duration-300 ${getRootAccessibilityClasses()}`}>
      
      {/* Container Filtrado com os Filtros de Daltonismo (Sem afetar a localização dos menus fixed) */}
      <div className={`w-full relative flex flex-col ${getContentFilterClasses()}`}>
        {/* Background Ambience Dots */}
        <div className="absolute inset-0 pointer-events-none bg-radial-gradient from-indigo-500/10 via-transparent to-transparent opacity-60 dark:opacity-40" />

        <div className="max-w-4xl mx-auto w-full px-4 py-8 relative space-y-6 flex-1">
          {/* Componente Header */}
          <Header
            isAdminLogged={isAdminLogged}
            onAdminClick={() => setShowAdminLogin(true)}
            onLogoutClick={handleAdminLogout}
            onAccessibilityClick={() => setShowAccessibility(true)}
            darkMode={darkMode}
            onToggleTheme={toggleTheme}
          />

        {/* Alternador de Abas de Visualização */}
        <div className="flex gap-2 p-1.5 rounded-2xl bg-neutral-100 dark:bg-slate-900/40 border border-neutral-200/50 dark:border-white/5 shadow-inner">
          <button
            onClick={() => setCurrentTab('posts')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              currentTab === 'posts'
                ? 'bg-white dark:bg-[#141417] text-indigo-600 dark:text-indigo-400 shadow-md border border-neutral-200/40 dark:border-white/5'
                : 'text-neutral-500 dark:text-slate-400 hover:text-neutral-800 dark:hover:text-white'
            }`}
          >
            <Newspaper className="w-4 h-4" />
            <span>Publicações ({posts.length})</span>
          </button>

          <button
            onClick={() => {
              if (!isAdminLogged) {
                setShowAdminLogin(true);
              } else {
                setCurrentTab('admin');
              }
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              currentTab === 'admin'
                ? 'bg-white dark:bg-[#141417] text-indigo-600 dark:text-indigo-400 shadow-md border border-neutral-200/40 dark:border-white/5'
                : 'text-neutral-500 dark:text-slate-400 hover:text-neutral-800 dark:hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Área de Postagem</span>
          </button>
        </div>

        {/* Quadro de Conteúdo Dinâmico */}
        <div className="space-y-6">
          {currentTab === 'admin' && isAdminLogged ? (
            <AdminPanel onPublish={handlePublish} onLogout={handleAdminLogout} />
          ) : (
            <div className="space-y-6">
              {posts.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#141417] border border-neutral-200/50 dark:border-white/5 space-y-3">
                  <ShieldAlert className="w-12 h-12 text-indigo-400 mx-auto animate-pulse" />
                  <h3 className="text-lg font-bold text-neutral-700 dark:text-slate-300">
                    O feed está limpo e vazio no momento!
                  </h3>
                  <p className="text-xs text-neutral-400 dark:text-slate-400 max-w-sm mx-auto">
                    Faça o login em <b>Área ADM</b> para postar novas histórias, embeds e lições ricas de design.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  <AnimatePresence mode="popLayout">
                    {posts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        isAdminLogged={isAdminLogged}
                        isLiked={post.likedBy?.includes(userId) || false}
                        onDelete={handleDelete}
                        onLike={handleLike}
                        onEdit={startEditing}
                        onAddComment={handleAddComment}
                        onTriggerToast={triggerToast}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <footer className="bg-neutral-100 dark:bg-[#0F0F12] border-t border-neutral-200/70 dark:border-white/10 px-6 py-4.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-400 dark:text-slate-500 gap-4 select-none">
          <div>
            <span>© 2026 FlowPublish — Compartilhamento e inclusão digital garantidos.</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="uppercase text-neutral-400 dark:text-slate-500 text-[10px] font-mono">v1.0.0-stable</span>
          </div>
        </footer>
      </div>
    </div>

      {/* Modal de Login de Administrador */}
      <AnimatePresence>
        {showAdminLogin && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowAdminLogin(false);
                setAdminError('');
              }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200 dark:border-slate-800 shadow-2xl p-6 md:p-8"
            >
              <div className="text-center space-y-3 mb-6">
                <div className="p-3 bg-indigo-50 dark:bg-slate-950 inline-flex rounded-full text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-slate-800">
                  <Key className="w-6 h-6 animate-pulse" />
                </div>
                <h3 className="text-lg font-extrabold text-neutral-800 dark:text-white">
                  Autenticação do Painel Supabase
                </h3>
                <p className="text-xs text-neutral-400 dark:text-slate-400">
                  Entre com suas credenciais oficiais de administrador para gerenciar o feed.
                </p>
              </div>

              <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
                <div className="space-y-1 text-left">
                  <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 px-1">E-mail Administrativo</label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="seu-admin@email.com"
                    className="w-full px-4 py-3 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-1 text-left">
                  <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 px-1">Senha de Acesso</label>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  />
                </div>

                {adminError && (
                  <p className="text-center text-xs font-semibold text-rose-500 animate-pulse bg-rose-500/5 py-2 rounded-xl">
                    ⚠️ {adminError}
                  </p>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminLogin(false);
                      setAdminError('');
                    }}
                    className="flex-1 py-3 text-sm font-bold bg-neutral-100 hover:bg-neutral-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-neutral-600 dark:text-slate-300 rounded-2xl transition cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl transition shadow-md shadow-indigo-500/10 cursor-pointer"
                  >
                    Entrar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de Acessibilidade */}
      <AnimatePresence>
        {showAccessibility && (
          <AccessibilityMenu
            accessibility={accessibility}
            setAccessibility={setAccessibility}
            onClose={() => setShowAccessibility(false)}
          />
        )}
      </AnimatePresence>

      {/* Modal de Edição de Publicação */}
      <AnimatePresence>
        {editingPost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingPost(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200 dark:border-slate-800 shadow-2xl p-6 md:p-8"
            >
              <div className="text-center space-y-2 mb-4">
                <h3 className="text-lg font-extrabold text-neutral-800 dark:text-white">
                  Editar Publicação
                </h3>
              </div>

              <form onSubmit={handleUpdateSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 px-1">Título</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 px-1">Conteúdo</label>
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 px-1">URL da Imagem (Opcional)</label>
                  <input
                    type="text"
                    value={editImageUrl}
                    onChange={(e) => setEditImageUrl(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 dark:text-slate-400 px-1">URL do Vídeo (Opcional)</label>
                  <input
                    type="text"
                    value={editVideoUrl}
                    onChange={(e) => setEditVideoUrl(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-slate-950 text-neutral-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingPost(null)}
                    className="flex-1 py-2.5 text-sm font-bold bg-neutral-100 hover:bg-neutral-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-neutral-600 dark:text-slate-300 rounded-2xl transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl transition shadow-md shadow-indigo-500/10 cursor-pointer"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de Confirmação de Exclusão */}
      <AnimatePresence>
        {postToDelete !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPostToDelete(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-neutral-200 dark:border-slate-800 shadow-2xl p-6 md:p-8 text-center space-y-4"
            >
              <div className="p-3 bg-rose-50 dark:bg-[#1a0f12] inline-flex rounded-full text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-[#333333]">
                <Trash2 className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-lg font-extrabold text-neutral-800 dark:text-white">
                Confirmar Exclusão
              </h3>
              <p className="text-xs text-neutral-500 dark:text-slate-450">
                Tem certeza que deseja apagar permanentemente essa publicação? Essa ação não pode ser desfeita.
              </p>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPostToDelete(null)}
                  className="flex-1 py-2.5 text-sm font-bold bg-neutral-100 hover:bg-neutral-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-neutral-600 dark:text-slate-300 rounded-2xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2.5 text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-2xl transition shadow-md shadow-rose-500/10 cursor-pointer"
                >
                  Excluir
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Notificação Toast Global */}
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      )}

      {/* SVG Color Blindness Filters (Sustained globally inside DOM to work across all routing states) */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="protanopia-filter">
            <feColorMatrix
              type="matrix"
              values="0.567, 0.433, 0.000, 0.000, 0.000,
                      0.558, 0.442, 0.000, 0.000, 0.000,
                      0.000, 0.242, 0.758, 0.000, 0.000,
                      0.000, 0.000, 0.000, 1.000, 0.000"
            />
          </filter>
          <filter id="deuteranopia-filter">
            <feColorMatrix
              type="matrix"
              values="0.625, 0.375, 0.000, 0.000, 0.000,
                      0.700, 0.300, 0.000, 0.000, 0.000,
                      0.000, 0.300, 0.700, 0.000, 0.000,
                      0.000, 0.000, 0.000, 1.000, 0.000"
            />
          </filter>
          <filter id="tritanopia-filter">
            <feColorMatrix
              type="matrix"
              values="0.950, 0.050, 0.000, 0.000, 0.000,
                      0.000, 0.433, 0.567, 0.000, 0.000,
                      0.000, 0.475, 0.525, 0.000, 0.000,
                      0.000, 0.000, 0.000, 1.000, 0.000"
            />
          </filter>
        </defs>
      </svg>

    </div>
  );
}
