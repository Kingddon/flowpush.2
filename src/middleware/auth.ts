import { Request, Response, NextFunction } from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient | null {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
    console.log('✅ Supabase client initialized in middleware');
  }
  return supabaseClient;
}

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token de autenticação não fornecido ou inválido' });
    }
    
    const token = authHeader.split(' ')[1];

    const client = getSupabaseClient();

    // Development fallback mock - only allowed if Supabase is not configured
    if (token === 'mock-jwt-token-for-development') {
      if (!client) {
        req.user = {
          id: 'mock-admin-id',
          email: 'admin@flowpublish.com',
          role: 'admin'
        };
        return next();
      } else {
        return res.status(401).json({ error: 'Supabase configurado. Por favor, autentique-se com sua conta real do Supabase.' });
      }
    }

    if (!client) {
      return res.status(503).json({ error: 'Supabase credentials missing. Mock login must be used or keys added.' });
    }
    
    // Auth validation with actual Supabase
    const { data: { user }, error } = await client.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ error: 'Token inválido ou expirado' });
    }

    // Determine role - default to 'user' unless email is 'admin@flowpublish.com' or 'guilhermeinaciobatista@gmail.com'
    let role = 'user';
    if (user.email === 'admin@flowpublish.com' || user.email === 'guilhermeinaciobatista@gmail.com') {
      role = 'admin';
    } else {
      try {
        const { data: adminData, error: adminError } = await client
          .from('admins')
          .select('role')
          .eq('id', user.id)
          .single();

        if (!adminError && adminData && adminData.role) {
          role = adminData.role;
        }
      } catch (err) {
        console.warn('Could not fetch role from admins table, defaulting to user:', err);
      }
    }

    req.user = {
      id: user.id,
      email: user.email || '',
      role: role
    };

    next();
  } catch (error: any) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Erro interno na validação de sessão' });
  }
}

export async function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  await requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
    }
    next();
  });
}
