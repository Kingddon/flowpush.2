import express, { Response } from "express";
import path from "path";
import fs from "fs/promises";
import { createServer } from "vite";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import pg from "pg";

// Load environmental variables
dotenv.config();

import { requireAuth, requireAdmin, AuthRequest } from './src/middleware/auth';
import { Comment, Post } from './src/types';

const DB_FILE = path.join(process.cwd(), "posts-db.json");

const initialData: Post[] = [
  {
    id: 1,
    title: "A Jornada do Design Visual Moderno",
    content: "O design moderno é muito mais do que estética: trata-se de criar uma dança invisível entre intenção, foco e clareza. Quando criamos espaços generosos, escolhemos paletas de cores confortáveis e tipografias de alta legibilidade, estamos na verdade respeitando o tempo e a mente do usuário. Este post demonstra uma curadoria limpa com foco em tipografia interativa.",
    imageUrl: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=800&q=80",
    videoUrl: "",
    timestamp: "09/06/2026, 02:15:00",
    likes: 0,
    comments: [],
    likedBy: []
  },
  {
    id: 2,
    title: "Vídeo Exemplo - Explore Novas Fronteiras",
    content: "Assista a este vídeo demonstrativo do Big Buck Bunny em alta definição. O FlowPublish suporta embeds diretos do YouTube, Vimeo ou link de vídeo de arquivo nativo MP4. Tudo é perfeitamente adaptável de maneira acessível.",
    imageUrl: "",
    videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
    timestamp: "09/06/2026, 01:10:00",
    likes: 0,
    comments: [],
    likedBy: []
  },
  {
    id: 3,
    title: "Acessibilidade Universal no Desenvolvimento Web",
    content: "A web foi concebida para ser para todos, independentemente de hardware, software, idioma, local ou habilidade física ou mental. No FlowPublish, mostramos como toggles nativos para dislexia, modos de alto contraste e filtros reais de simulação para daltonismo (Deuteranopia, Protanopia, Tritanopia) podem aproximar a tecnologia do coração humano.",
    imageUrl: "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=800&q=80",
    videoUrl: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
    timestamp: "08/06/2026, 23:45:00",
    likes: 0,
    comments: [],
    likedBy: []
  }
];

// Lazy-loaded Supabase state
let supabase: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return null;
  }
  if (!supabase) {
    try {
      supabase = createClient(url, anonKey);
      console.log("✅ Supabase Client initialized lazily in server.ts");
    } catch (err) {
      console.error("❌ Failed to initialize Supabase client lazily:", err);
    }
  }
  return supabase;
}

// Lazy-loaded PostgreSQL pool for Direct Database Support
let pgPool: pg.Pool | null = null;

function getPgPool(): pg.Pool | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return null;
  }
  if (!pgPool) {
    try {
      // Disable certificate checks to allow self-signed and custom database CA chains (common with Cloud providers)
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
      pgPool = new pg.Pool({
        connectionString,
        ssl: connectionString.includes('localhost') || connectionString.includes('127.0.0.1') ? false : { rejectUnauthorized: false }
      });
      console.log("✅ PostgreSQL Connection Pool initialized lazily using DATABASE_URL");
    } catch (err) {
      console.error("❌ Failed to initialize PostgreSQL Pool:", err);
    }
  }
  return pgPool;
}

async function initPgDatabase() {
  const pool = getPgPool();
  if (!pool) return;
  try {
    // Create posts table if it does not exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS posts (
        id BIGINT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        image_url TEXT,
        video_url TEXT,
        timestamp TEXT NOT NULL,
        likes INT DEFAULT 0,
        liked_by TEXT[] DEFAULT '{}',
        comments JSONB DEFAULT '[]'
      )
    `);

    // Create admins table if it does not exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id VARCHAR(255) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'user',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Pre-seed user as admin to avoid table mismatch or manual insert failure
    await pool.query(`
      INSERT INTO admins (id, email, role)
      VALUES ('f4634e09-055f-46ff-9657-1747e06e258d', 'guilhermeinaciobatista@gmail.com', 'admin')
      ON CONFLICT (id) DO UPDATE SET email = 'guilhermeinaciobatista@gmail.com', role = 'admin'
    `).catch(() => {});

    console.log("✅ PostgreSQL tables ensured and seeded in DATABASE_URL target location!");
  } catch (err) {
    console.error("❌ Error initializing PostgreSQL tables:", err);
  }
}

interface SupabasePostRow {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  video_url: string | null;
  timestamp: string;
  likes: number;
  liked_by: string[];
  comments: any; 
}

function mapRowToPost(row: SupabasePostRow): Post {
  return {
    id: Number(row.id),
    title: row.title,
    content: row.content,
    imageUrl: row.image_url || undefined,
    videoUrl: row.video_url || undefined,
    timestamp: row.timestamp,
    likes: row.likes || 0,
    likedBy: row.liked_by || [],
    comments: Array.isArray(row.comments) ? row.comments : [],
  };
}

function mapPostToRow(post: Post): Partial<SupabasePostRow> {
  return {
    id: post.id,
    title: post.title,
    content: post.content,
    image_url: post.imageUrl || null,
    video_url: post.videoUrl || null,
    timestamp: post.timestamp,
    likes: post.likes || 0,
    liked_by: post.likedBy || [],
    comments: post.comments || [],
  };
}

async function readDb(): Promise<Post[]> {
  try {
    const content = await fs.readFile(DB_FILE, "utf-8");
    return JSON.parse(content);
  } catch (err) {
    await fs.writeFile(DB_FILE, JSON.stringify(initialData, null, 2), "utf-8");
    return initialData;
  }
}

async function writeDb(data: Post[]): Promise<void> {
  await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// Cascading unified database operations supporting pgPool, supabase, and posts-db.json fallback
async function getPostsFromPg(): Promise<Post[] | null> {
  const pool = getPgPool();
  if (!pool) return null;
  try {
    const res = await pool.query('SELECT * FROM posts ORDER BY id DESC');
    return res.rows.map(row => ({
      id: Number(row.id),
      title: row.title,
      content: row.content,
      imageUrl: row.image_url || undefined,
      videoUrl: row.video_url || undefined,
      timestamp: row.timestamp,
      likes: row.likes || 0,
      likedBy: row.liked_by || [],
      comments: Array.isArray(row.comments) ? row.comments : []
    }));
  } catch (err) {
    console.error("❌ PG Error fetching posts from PG:", err);
    return null;
  }
}

async function insertPostToPg(post: Post): Promise<boolean> {
  const pool = getPgPool();
  if (!pool) return false;
  try {
    await pool.query(
      `INSERT INTO posts (id, title, content, image_url, video_url, timestamp, likes, liked_by, comments)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        post.id,
        post.title,
        post.content,
        post.imageUrl || null,
        post.videoUrl || null,
        post.timestamp,
        post.likes || 0,
        post.likedBy || [],
        JSON.stringify(post.comments || [])
      ]
    );
    return true;
  } catch (err) {
    console.error("❌ PG Error inserting post to PG:", err);
    return false;
  }
}

async function updatePostInPg(post: Post): Promise<boolean> {
  const pool = getPgPool();
  if (!pool) return false;
  try {
    await pool.query(
      `UPDATE posts 
       SET title = $1, content = $2, image_url = $3, video_url = $4, likes = $5, liked_by = $6, comments = $7 
       WHERE id = $8`,
      [
        post.title,
        post.content,
        post.imageUrl || null,
        post.videoUrl || null,
        post.likes || 0,
        post.likedBy || [],
        JSON.stringify(post.comments || []),
        post.id
      ]
    );
    return true;
  } catch (err) {
    console.error("❌ PG Error updating post in PG:", err);
    return false;
  }
}

async function deletePostFromPg(id: number): Promise<boolean> {
  const pool = getPgPool();
  if (!pool) return false;
  try {
    await pool.query('DELETE FROM posts WHERE id = $1', [id]);
    return true;
  } catch (err) {
    console.error("❌ PG Error deleting post from PG:", err);
    return false;
  }
}

async function getSinglePost(postId: number): Promise<Post | null> {
  // 1. Try Direct PostgreSQL (DATABASE_URL)
  const pool = getPgPool();
  if (pool) {
    try {
      const res = await pool.query('SELECT * FROM posts WHERE id = $1', [postId]);
      if (res.rows.length > 0) {
        const row = res.rows[0];
        return {
          id: Number(row.id),
          title: row.title,
          content: row.content,
          imageUrl: row.image_url || undefined,
          videoUrl: row.video_url || undefined,
          timestamp: row.timestamp,
          likes: row.likes || 0,
          likedBy: row.liked_by || [],
          comments: Array.isArray(row.comments) ? row.comments : []
        };
      }
    } catch (err) {
      console.error("❌ PG Error fetching single post:", err);
    }
  }

  // 2. Try Supabase Client
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client
        .from("posts")
        .select("*")
        .eq("id", postId)
        .single();
      if (!error && data) {
        return mapRowToPost(data as SupabasePostRow);
      }
    } catch (err) {
      console.error("❌ Supabase Error fetching single post:", err);
    }
  }

  // 3. Fallback Local JSON
  const posts = await readDb();
  return posts.find(p => p.id === postId) || null;
}

async function savePost(post: Post): Promise<boolean> {
  // 1. Try PG update
  const pgSuccess = await updatePostInPg(post);
  
  // 2. Try Supabase update
  const client = getSupabaseClient();
  if (client) {
    try {
      const row = mapPostToRow(post);
      await client
        .from("posts")
        .update(row)
        .eq("id", post.id);
    } catch (err) {
      console.error("❌ Supabase update error:", err);
    }
  }

  // 3. Keep local JSON updated too for robustness
  const posts = await readDb();
  const updatedPosts = posts.map(p => p.id === post.id ? post : p);
  await writeDb(updatedPosts);
  return true;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize PG database tables if DATABASE_URL is active
  await initPgDatabase();

  // Rota de login (Supports both Supabase and mock fallback out of the box)
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: "Email e senha são obrigatórios" });
      }

      const client = getSupabaseClient();

      if (!client) {
        // Fallback para desenvolvimento local sem chaves configuradas
        if (email === "admin@flowpublish.com" && password === "admin123") {
          return res.json({
            success: true,
            token: "mock-jwt-token-for-development",
            user: {
              id: "mock-admin-id",
              email: "admin@flowpublish.com",
              role: "admin"
            }
          });
        }
        return res.status(400).json({ error: "Configuração do Supabase ausente. Para testar use: admin@flowpublish.com / admin123" });
      }

      // Autenticar com Supabase
      const { data: authData, error: authError } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (authError || !authData.user) {
        // Fallback em caso de chave configurada mas falha com mock
        if (email === "admin@flowpublish.com" && password === "admin123") {
          return res.json({
            success: true,
            token: "mock-jwt-token-for-development",
            user: {
              id: "mock-admin-id",
              email: "admin@flowpublish.com",
              role: "admin"
            }
          });
        }
        return res.status(401).json({ error: authError?.message || "Credenciais inválidas" });
      }

      // Verificar se é admin
      let role = "user";
      if (authData.user.email === "admin@flowpublish.com" || authData.user.email === "guilhermeinaciobatista@gmail.com") {
        role = "admin";
      } else {
        try {
          const { data: adminData, error: adminError } = await client
            .from('admins')
            .select('role')
            .eq('id', authData.user.id)
            .single();

          if (!adminError && adminData && adminData.role) {
            role = adminData.role;
          }
        } catch (err) {
          console.warn("Could not retrieve admin role from admins table, defaulting to user:", err);
        }
      }

      // Retornar token e dados do usuário
      res.json({
        success: true,
        token: authData.session?.access_token,
        user: {
          id: authData.user.id,
          email: authData.user.email,
          role: role
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: "Erro no login" });
    }
  });

  // Rota para verificar token
  app.get("/api/auth/verify", requireAuth, async (req: AuthRequest, res) => {
    res.json({
      success: true,
      user: req.user
    });
  });

  // Rota para logout
  app.post("/api/auth/logout", requireAuth, async (req: AuthRequest, res) => {
    try {
      const client = getSupabaseClient();
      if (client) {
        await client.auth.signOut();
      }
      res.json({ success: true, message: "Logout realizado com sucesso" });
    } catch (error) {
      res.status(500).json({ error: "Erro no logout" });
    }
  });

  // GET: Fetch all posts
  app.get("/api/posts", async (req, res) => {
    try {
      // 1. Try Direct PostgreSQL (DATABASE_URL)
      const pgPosts = await getPostsFromPg();
      if (pgPosts !== null) {
        return res.json(pgPosts);
      }

      // 2. Try Supabase Client
      const client = getSupabaseClient();
      if (client) {
        try {
          const { data, error } = await client
            .from("posts")
            .select("*")
            .order("id", { ascending: false });

          if (error) {
            throw error;
          }

          if (data) {
            return res.json((data as SupabasePostRow[]).map(mapRowToPost));
          }
        } catch (sErr: any) {
          console.warn("[Supabase Sync] Não foi possível carregar as publicações do Supabase. Usando base de dados local.");
        }
      }

      // 3. Fallback Local JSON
      const posts = await readDb();
      res.json(posts);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao ler publicações" });
    }
  });

  // POST: Create a new post (ADMIN only)
  app.post("/api/posts", requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { title, content, imageUrl, videoUrl } = req.body;
      if (!title || !content) {
        return res.status(400).json({ error: "Título e conteúdo são obrigatórios" });
      }

      const newPost: Post = {
        id: Date.now(),
        title,
        content,
        imageUrl: imageUrl || undefined,
        videoUrl: videoUrl || undefined,
        timestamp: new Date().toLocaleString("pt-BR"),
        likes: 0,
        comments: [],
        likedBy: [],
        createdBy: req.user?.id  // registra quem criou
      };

      // 1. PG Insert
      const pgSuccess = await insertPostToPg(newPost);

      // 2. Supabase Insert
      const client = getSupabaseClient();
      if (client) {
        try {
          const row = mapPostToRow(newPost);
          await client
            .from("posts")
            .insert([row]);
        } catch (sErr: any) {
          console.warn("[Supabase Sync] Erro ao salvar no Supabase, usando fallback local");
        }
      }

      // 3. Local fallback (always run or fallback)
      const posts = await readDb();
      const updatedPosts = [newPost, ...posts];
      await writeDb(updatedPosts);
      res.status(201).json(newPost);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao criar publicação" });
    }
  });

  // POST: Like / Unlike a post
  app.post("/api/posts/:id/like", async (req, res) => {
    try {
      const { id } = req.params;
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "userId inválido" });
      }

      const postId = parseInt(id, 10);
      const post = await getSinglePost(postId);
      if (!post) {
        return res.status(404).json({ error: "Publicação não encontrada" });
      }

      const likedBy = post.likedBy || [];
      const isAlreadyLiked = likedBy.includes(userId);
      let newLikedBy = [...likedBy];
      let likes = post.likes || 0;

      if (isAlreadyLiked) {
        newLikedBy = newLikedBy.filter((uid) => uid !== userId);
        likes = Math.max(0, likes - 1);
      } else {
        newLikedBy.push(userId);
        likes = likes + 1;
      }

      const updatedPost = {
        ...post,
        likes,
        likedBy: newLikedBy
      };

      await savePost(updatedPost);
      res.json(updatedPost);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao curtir publicação" });
    }
  });

  // POST: Add a comment to a post
  app.post("/api/posts/:id/comments", async (req, res) => {
    try {
      const { id } = req.params;
      const { author, text } = req.body;
      if (!author || !text) {
        return res.status(400).json({ error: "Autor e texto são obrigatórios" });
      }

      const postId = parseInt(id, 10);
      const post = await getSinglePost(postId);
      if (!post) {
        return res.status(404).json({ error: "Publicação não encontrada" });
      }

      const newComment: Comment = {
        id: `comm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        author,
        text,
        timestamp: new Date().toLocaleString("pt-BR"),
      };

      const updatedPost = {
        ...post,
        comments: [...(post.comments || []), newComment]
      };

      await savePost(updatedPost);
      res.status(201).json(updatedPost);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao adicionar comentário" });
    }
  });

  // DELETE: Delete a post (ADMIN only)
  app.delete("/api/posts/:id", requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const postId = parseInt(id, 10);

      // 1. Try PG delete
      await deletePostFromPg(postId);

      // 2. Try Supabase delete
      const client = getSupabaseClient();
      if (client) {
        try {
          await client
            .from("posts")
            .delete()
            .eq("id", postId);
        } catch (sErr: any) {
          console.warn("[Supabase Sync] Erro ao deletar no Supabase, usando fallback local");
        }
      }

      // 3. Local delete fallback (always run to guarantee consistency)
      const posts = await readDb();
      const updatedPosts = posts.filter((post) => post.id !== postId);
      await writeDb(updatedPosts);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao deletar publicação" });
    }
  });

  // PUT: Editar uma publicação existente (Apenas ADMIN)
  app.put("/api/posts/:id", requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const postId = parseInt(id, 10);
      const { title, content, imageUrl, videoUrl } = req.body;

      if (!title || !content) {
        return res.status(400).json({ error: "Título e conteúdo são obrigatórios" });
      }

      const post = await getSinglePost(postId);
      if (!post) {
        return res.status(404).json({ error: "Publicação não encontrada" });
      }

      const updatedPost: Post = {
        ...post,
        title,
        content,
        imageUrl: imageUrl || undefined,
        videoUrl: videoUrl || undefined
      };

      await savePost(updatedPost);
      res.json(updatedPost);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao atualizar publicação" });
    }
  });

  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    const viteInstance = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(viteInstance.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: any, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
