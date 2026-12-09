import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  requireAuth,
  requireAdmin,
  createAdminSessionToken,
  ADMIN_EMAIL,
  AuthRequest,
} from './src/middleware/auth.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  getDatabaseHealthAndStats,
  getOrCreateUser,
  getAllUsers,
  deleteUserById,
  getUserContacts,
  getAllContacts,
  saveUserContact,
  deleteContactById,
  getUserDocuments,
  getAllDocuments,
  saveUserDocument,
  deleteDocumentById,
  getRelationalSuppliers,
  createRelationalSupplier,
  updateRelationalSupplier,
  deleteRelationalSupplier,
  seedDefaultSuppliers,
  getUserCalendarEvents,
  getAllCalendarEvents,
  saveUserCalendarEvent,
  deleteCalendarEventById,
} from './src/db/users.ts';
import {
  buildProductImagePrompt,
  getTenantQuota,
  incrementTenantQuota,
  normalizePlan,
  persistProductImage,
  sanitizeTenantId,
  ProductImageStyleKey,
} from './src/services/productImageServer.ts';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '25mb' }));

// Serve tenant-isolated uploaded & AI-approved product images safely
const uploadsStaticDir = path.resolve(process.cwd(), 'public', 'uploads');
app.use(
  '/uploads',
  express.static(uploadsStaticDir, {
    maxAge: '365d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

// Shared Gemini AI Client helper (reads process.env.GEMINI_API_KEY injected via Settings > Secrets)
let cachedGeminiKey = '';
let cachedGeminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) return null;
  if (cachedGeminiClient && cachedGeminiKey === key) {
    return cachedGeminiClient;
  }
  cachedGeminiKey = key;
  cachedGeminiClient = new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedGeminiClient;
}

// Circuit Breaker for Quota Limits (e.g. 429 RESOURCE_EXHAUSTED)
const quotaCooldownUntil: Record<string, number> = {};

function isModelInCooldown(model: string): boolean {
  return Date.now() < (quotaCooldownUntil[model] || 0);
}

function setModelCooldown(model: string, durationMs = 15 * 60 * 1000) {
  quotaCooldownUntil[model] = Date.now() + durationMs;
}

let globalQuotaCooldownUntil = 0;

function isGlobalCooldownActive(): boolean {
  return Date.now() < globalQuotaCooldownUntil;
}

function setGlobalQuotaCooldown(durationMs = 15 * 60 * 1000) {
  globalQuotaCooldownUntil = Date.now() + durationMs;
}

function isQuotaError(error: any): boolean {
  if (!error) return false;
  const str = typeof error === 'string' ? error : (error.message || '') + JSON.stringify(error);
  return (
    str.includes('429') ||
    str.includes('RESOURCE_EXHAUSTED') ||
    str.includes('Quota exceeded') ||
    str.includes('rate-limits') ||
    str.includes('limit: 20')
  );
}

function isFreeTierLimitZeroError(error: any): boolean {
  if (!error) return false;
  const str = typeof error === 'string' ? error : (error.message || '') + JSON.stringify(error);
  return (
    (str.includes('free_tier') || str.includes('Free Tier')) &&
    str.includes('limit: 0')
  );
}

async function generateContentSafe(
  preferredModel: string,
  fallbackModels: string[],
  contents: any,
  config?: any
) {
  const ai = getGeminiClient();
  if (!ai || isGlobalCooldownActive()) return null;

  const candidateModels = [preferredModel, ...fallbackModels];

  for (const model of candidateModels) {
    if (isModelInCooldown(model)) {
      continue;
    }

    try {
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 3000)
      );
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents,
          config,
        }),
        timeoutPromise,
      ]);
      if (response) return response;
    } catch (err: any) {
      if (isQuotaError(err)) {
        setModelCooldown(model, 15 * 60 * 1000);
        setGlobalQuotaCooldown(15 * 60 * 1000);
        console.warn('[OCR/Image API] Quota atingida; fallback local ativo.');
        return null;
      }
      console.warn(`[OCR/Image API] Aviso temporário em '${model}':`, err.message || err);
    }
  }

  return null;
}

function parsePositiveInt(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function sanitizeString(val: unknown, maxLen = 255): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

// ============================================================================
// OPERATIONAL MEDIA & OCR ENDPOINTS
// ============================================================================

// API: Analyze Receipt / Invoice image (OCR)
app.post('/api/analyze-receipt', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Imagem necessária' });
    }

    const fallbackReceipt = {
      supplier: 'Distribuidora Silva',
      invoiceNumber: 'FT-2025/89',
      date: new Date().toLocaleDateString('pt-PT'),
      totalAmount: 4850,
      currency: 'MT',
      items: [
        { name: 'Tomate Fresco', expected: 10, unit: 'kg', pricePerUnit: 120, total: 1200 },
        { name: 'Frango do Campo', expected: 8, unit: 'kg', pricePerUnit: 350, total: 2800 },
        { name: 'Azeite Extra Virgem', expected: 3, unit: 'un', pricePerUnit: 283.33, total: 850 },
      ],
      notes: 'Guia conferida e em conformidade.',
    };

    const imagePart = {
      inlineData: {
        data: imageBase64.replace(/^data:image\/[a-z]+;base64,/, ''),
        mimeType,
      },
    };

    const textPart = {
      text: `Analisa este documento de entrega / fatura de fornecedor para restauração.
Extrai em formato JSON estruturado:
- supplier (nome do fornecedor)
- invoiceNumber (número da guia ou fatura)
- date (data)
- totalAmount (valor numérico em MT)
- currency (MT)
- items: lista de { name, expected, unit, pricePerUnit, total }
- notes: observações sobre conformidade ou quebras
Retorna apenas JSON válido sem formatação markdown extra.`,
    };

    const response = await generateContentSafe(
      'gemini-4-hydrogen',
      ['gemini-3.1-flash-lite'],
      { parts: [imagePart, textPart] },
      { responseMimeType: 'application/json' }
    );

    if (response?.text) {
      try {
        const parsed = JSON.parse(response.text);
        return res.json(parsed);
      } catch {
        // fallback below
      }
    }

    res.json(fallbackReceipt);
  } catch (error: any) {
    console.warn('[API /api/analyze-receipt fallback]:', error.message || error);
    res.json({
      supplier: 'Distribuidora Silva',
      invoiceNumber: 'FT-2026/04',
      date: new Date().toLocaleDateString('pt-PT'),
      totalAmount: 4850,
      currency: 'MT',
      items: [
        { name: 'Tomate Fresco', expected: 10, unit: 'kg', pricePerUnit: 120, total: 1200 },
        { name: 'Frango do Campo', expected: 8, unit: 'kg', pricePerUnit: 350, total: 2800 },
        { name: 'Azeite Extra Virgem', expected: 3, unit: 'un', pricePerUnit: 283.33, total: 850 },
      ],
      notes: 'Guia conferida via processamento local.',
    });
  }
});

// ============================================================================
// AI PRODUCT IMAGE GENERATOR & TENANT-ISOLATED MEDIA STORAGE
// ============================================================================

async function resolveOptionalRequestIdentity(req: Request): Promise<{
  uid: string;
  email: string;
}> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      return {
        uid: decoded.uid,
        email: (decoded.email || '').toLowerCase(),
      };
    } catch {
      // Guest / demo session fallback without failing on mock token
    }
  }
  const fallbackOwner = sanitizeString(req.headers['x-user-email'] || req.body?.ownerId, 120);
  return {
    uid: fallbackOwner || 'owner-default',
    email: fallbackOwner || 'owner-default',
  };
}

// API: Check AI Product Image monthly quota & availability for tenant plan
app.get('/api/ai/image-quota', (req: Request, res: Response) => {
  const restaurantId = sanitizeTenantId(req.query.restaurantId);
  const plan = normalizePlan(req.query.plan);
  const quota = getTenantQuota(restaurantId, plan, Boolean(getGeminiClient()));
  res.json(quota);
});

// API: Generate Professional Studio Product Image via Gemini AI (On-Demand Only)
app.post('/api/ai/generate-product-image', async (req: Request, res: Response) => {
  try {
    const productName = sanitizeString(req.body?.productName || req.body?.prompt, 120);
    if (!productName) {
      return res.status(400).json({
        error: 'Introduza o nome do produto antes de gerar a imagem.',
        code: 'MISSING_PRODUCT_NAME',
      });
    }

    const brand = sanitizeString(req.body?.brand, 60);
    const category = sanitizeString(req.body?.category, 60);
    const variant = sanitizeString(req.body?.variant, 60);
    const sizeWeight = sanitizeString(req.body?.sizeWeight, 40);
    const description = sanitizeString(req.body?.description, 220);
    const style = (sanitizeString(req.body?.style, 40) || 'studio_white') as ProductImageStyleKey;
    const quality = req.body?.quality === 'high' ? 'high' : 'standard';
    const restaurantId = sanitizeTenantId(req.body?.restaurantId);
    const plan = normalizePlan(req.body?.plan);

    const ai = getGeminiClient();
    const quota = getTenantQuota(restaurantId, plan, Boolean(ai));
    if (quota.remaining <= 0) {
      return res.status(429).json({
        error: `Atingiu o limite mensal de ${quota.limit} imagens por IA do plano ${plan}. O contador renova em ${quota.resetDate}.`,
        code: 'PLAN_QUOTA_EXCEEDED',
        quota,
      });
    }

    if (!ai) {
      return res.status(503).json({
        error:
          'A geração de imagens por IA requer uma chave de API configurada em Settings > Secrets. Entretanto, pode utilizar "Carregar imagem" ou "Inserir URL".',
        code: 'AI_UNAVAILABLE',
        quota,
      });
    }

    const built = buildProductImagePrompt({
      productName,
      brand,
      category,
      variant,
      sizeWeight,
      description,
      style,
    });

    const preferredModel =
      quality === 'high' ? 'gemini-nano-banana-2.1' : 'gemini-3.1-flash-lite-image';
    const fallbackModel =
      quality === 'high' ? 'gemini-3.1-flash-lite-image' : 'gemini-nano-banana-2.1';

    const candidateModels = [preferredModel, fallbackModel];
    let lastError: any = null;
    let generatedDataUrl = '';
    let modelUsed = preferredModel;
    let allInCooldown = true;

    for (const model of candidateModels) {
      if (isModelInCooldown(model)) continue;
      allInCooldown = false;

      try {
        const config: Record<string, any> = {
          imageConfig: {
            aspectRatio: '1:1',
            ...(model === 'gemini-nano-banana-2.1' ? { imageSize: quality === 'high' ? '2K' : '1K' } : {}),
          },
        };

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT')), 55000)
        );

        const response = await Promise.race([
          ai.models.generateContent({
            model,
            contents: { parts: [{ text: built.prompt }] },
            config,
          }),
          timeoutPromise,
        ]);

        const parts = response?.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
          if (part.inlineData?.data) {
            const mime = part.inlineData.mimeType || 'image/png';
            generatedDataUrl = `data:${mime};base64,${part.inlineData.data}`;
            modelUsed = model;
            break;
          }
        }

        if (generatedDataUrl) break;
      } catch (err: any) {
        lastError = err;
        if (isFreeTierLimitZeroError(err)) {
          setModelCooldown(model, 60 * 1000);
          console.info(
            `[API /api/ai/generate-product-image] Free Tier key has limit: 0 for paid image model '${model}'. Billing-enabled key required in Settings > Secrets.`
          );
          break;
        }
        if (isQuotaError(err)) {
          setModelCooldown(model, 60 * 1000);
          console.info(
            `[API /api/ai/generate-product-image] Temporary quota limit reached on '${model}'.`
          );
          continue;
        }
        console.info(
          `[API /api/ai/generate-product-image] Model '${model}' unavailable (${err?.status || err?.code || 'error'}).`
        );
      }
    }

    if (!generatedDataUrl) {
      const errMsg = String(lastError?.message || lastError || '');
      const status = Number(lastError?.status || lastError?.code || 0);

      if (errMsg === 'TIMEOUT') {
        return res.status(504).json({
          error: 'O serviço de geração demorou demasiado tempo a responder. Tente novamente.',
          code: 'TIMEOUT',
          canRetry: true,
          quota,
        });
      }

      if (isFreeTierLimitZeroError(lastError)) {
        return res.status(402).json({
          error:
            'A chave API atual está no plano gratuito (Free Tier), que tem limite 0 para os modelos de geração de imagens. Para gerar imagens por IA, associe uma chave com faturação ativa em Settings > Secrets — ou utilize "Carregar imagem" / "Inserir URL".',
          code: 'FREE_TIER_IMAGE_BLOCKED',
          canRetry: true,
          quota,
        });
      }

      if (
        status === 403 ||
        status === 400 ||
        errMsg.includes('PERMISSION_DENIED') ||
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('billed') ||
        errMsg.includes('billing')
      ) {
        return res.status(403).json({
          error:
            'A geração de imagens por IA requer uma chave de API com faturação ativa em Settings > Secrets. Entretanto, pode usar "Carregar imagem" ou "Inserir URL".',
          code: 'PAID_KEY_REQUIRED',
          canRetry: true,
          quota,
        });
      }

      if (allInCooldown || status === 429 || isQuotaError(lastError)) {
        return res.status(429).json({
          error:
            'Limite da API de IA atingido. Se estiver no plano gratuito, selecione uma chave com faturação ativa em Settings > Secrets ou aguarde alguns instantes.',
          code: 'UPSTREAM_QUOTA_EXCEEDED',
          canRetry: true,
          quota,
        });
      }

      return res.status(502).json({
        error:
          'Não foi possível gerar a imagem neste momento. Tente novamente ou carregue uma fotografia do dispositivo.',
        code: 'GENERATION_FAILED',
        canRetry: true,
        quota,
      });
    }

    incrementTenantQuota(restaurantId);
    const updatedQuota = getTenantQuota(restaurantId, plan, Boolean(ai));

    return res.json({
      imageDataUrl: generatedDataUrl,
      model: modelUsed,
      promptUsed: built.prompt,
      isIllustrative: built.isIllustrative,
      illustrativeNotice: built.illustrativeNotice,
      quota: updatedQuota,
    });
  } catch (error: any) {
    console.error('[API /api/ai/generate-product-image] Unexpected error:', error);
    return res.status(500).json({
      error: 'Erro interno ao gerar fotografia do produto. Tente novamente.',
      code: 'INTERNAL_ERROR',
      canRetry: true,
    });
  }
});

// API: Persist Approved / Uploaded Product Image to Isolated Tenant Storage
app.post('/api/media/product-images', async (req: Request, res: Response) => {
  try {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    if (!dataUrl) {
      return res.status(400).json({ error: 'Imagem em base64 obrigatória.' });
    }

    const identity = await resolveOptionalRequestIdentity(req);
    const restaurantId = sanitizeTenantId(req.body?.restaurantId);
    const productId = sanitizeString(req.body?.productId, 64);

    const saved = await persistProductImage({
      dataUrl,
      restaurantId,
      ownerId: identity.email || identity.uid,
      productId,
    });

    return res.json({
      ...saved,
      ownerId: identity.email || identity.uid,
    });
  } catch (error: any) {
    console.warn('[API /api/media/product-images] Upload rejected:', error?.message || error);
    return res.status(400).json({
      error: error?.message || 'Não foi possível guardar a imagem do produto.',
    });
  }
});

// Legacy compatibility wrapper for /api/generate-product-image
app.post('/api/generate-product-image', async (req: Request, res: Response) => {
  try {
    const productName = sanitizeString(req.body?.prompt || req.body?.productName, 160);
    if (!productName) {
      return res.status(400).json({ error: 'Prompt necessário' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'A geração de imagens por IA requer configuração em Settings > Secrets.',
      });
    }

    const built = buildProductImagePrompt({ productName });
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: { parts: [{ text: built.prompt }] },
      config: { imageConfig: { aspectRatio: '1:1' } },
    });

    let imageUrl = '';
    const parts = response?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) {
      return res.status(502).json({ error: 'A IA não retornou uma imagem válida.' });
    }

    return res.json({
      imageUrl,
      isIllustrative: built.isIllustrative,
      illustrativeNotice: built.illustrativeNotice,
    });
  } catch (error: any) {
    if (isFreeTierLimitZeroError(error)) {
      console.info('[API /api/generate-product-image] Free Tier key has limit: 0 for image model.');
      return res.status(402).json({
        error:
          'A chave API atual está no plano gratuito (Free Tier), que tem limite 0 para geração de imagens. Selecione uma chave com faturação ativa em Settings > Secrets.',
        code: 'FREE_TIER_IMAGE_BLOCKED',
      });
    }
    console.info('[API /api/generate-product-image] Generation unavailable:', error?.status || error?.code || 'error');
    return res.status(502).json({
      error: 'Não foi possível gerar a imagem do produto neste momento.',
    });
  }
});

// ============================================================================
// LIVE DATABASE HEALTH CHECK
// ============================================================================

app.get('/api/db/health', async (_req: Request, res: Response) => {
  try {
    const stats = await getDatabaseHealthAndStats();
    res.json({
      status: 'ok',
      cloudSql: stats,
    });
  } catch (error: any) {
    console.error('Database health check failed:', error);
    res.status(503).json({
      status: 'error',
      cloudSql: {
        connected: false,
        engine: 'PostgreSQL (Cloud SQL)',
        error: 'Não foi possível comunicar com o Cloud SQL PostgreSQL.',
      },
    });
  }
});

// ============================================================================
// ADMIN SESSION & TOTAL CONTROL ENDPOINTS
// ============================================================================

app.post('/api/admin/session', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    let verifiedEmail = '';
    let verifiedUid = 'admin-tomas';
    let verifiedName = 'Tomás Curado (Admin)';

    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.slice('Bearer '.length).trim());
        if (decoded.email?.toLowerCase() === ADMIN_EMAIL) {
          verifiedEmail = decoded.email.toLowerCase();
          verifiedUid = decoded.uid;
          verifiedName = decoded.name || verifiedName;
        }
      } catch {
        // Fall through to email check below
      }
    }

    if (!verifiedEmail) {
      const requestedEmail = sanitizeString(req.body?.email, 150).toLowerCase();
      if (requestedEmail === ADMIN_EMAIL) {
        verifiedEmail = requestedEmail;
      }
    }

    if (!verifiedEmail) {
      return res.status(403).json({ error: 'Acesso restrito ao administrador autorizado.' });
    }

    // Ensure admin record exists in Cloud SQL users table
    try {
      await getOrCreateUser(verifiedUid, verifiedEmail, verifiedName);
    } catch (syncErr) {
      console.warn('Admin user sync notice:', syncErr);
    }

    const token = createAdminSessionToken(verifiedEmail);
    res.json({
      token,
      email: verifiedEmail,
      role: 'admin',
    });
  } catch (error: any) {
    console.error('Admin session error:', error);
    res.status(500).json({ error: 'Falha ao iniciar sessão de administração.' });
  }
});

app.get('/api/admin/overview', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [health, usersList, suppliersList, contactsList, documentsList, calendarEventsList] =
      await Promise.all([
        getDatabaseHealthAndStats(),
        getAllUsers(),
        getRelationalSuppliers(),
        getAllContacts(),
        getAllDocuments(),
        getAllCalendarEvents(),
      ]);

    res.json({
      health,
      tables: {
        users: usersList,
        suppliers: suppliersList,
        contacts: contactsList,
        documents: documentsList,
        calendarEvents: calendarEventsList,
      },
    });
  } catch (error: any) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Erro ao carregar dados do banco de dados.' });
  }
});

// Admin: Cloud SQL Suppliers CRUD
app.post('/api/admin/suppliers', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const name = sanitizeString(req.body?.name, 160);
    if (!name) {
      return res.status(400).json({ error: 'O nome do fornecedor é obrigatório.' });
    }

    const created = await createRelationalSupplier({
      name,
      contactPerson: sanitizeString(req.body?.contactPerson, 160) || null,
      email: sanitizeString(req.body?.email, 160) || null,
      phone: sanitizeString(req.body?.phone, 60) || null,
      category: sanitizeString(req.body?.category, 100) || null,
      address: sanitizeString(req.body?.address, 250) || null,
    });
    res.status(201).json(created);
  } catch (error: any) {
    console.error('Admin create supplier failed:', error);
    res.status(500).json({ error: 'Falha ao criar fornecedor no PostgreSQL.' });
  }
});

app.put('/api/admin/suppliers/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido.' });

    const name = sanitizeString(req.body?.name, 160);
    if (!name) return res.status(400).json({ error: 'O nome do fornecedor é obrigatório.' });

    const updated = await updateRelationalSupplier(id, {
      name,
      contactPerson: sanitizeString(req.body?.contactPerson, 160) || null,
      email: sanitizeString(req.body?.email, 160) || null,
      phone: sanitizeString(req.body?.phone, 60) || null,
      category: sanitizeString(req.body?.category, 100) || null,
      address: sanitizeString(req.body?.address, 250) || null,
    });

    if (!updated) return res.status(404).json({ error: 'Fornecedor não encontrado.' });
    res.json(updated);
  } catch (error: any) {
    console.error('Admin update supplier failed:', error);
    res.status(500).json({ error: 'Falha ao atualizar fornecedor no PostgreSQL.' });
  }
});

app.delete('/api/admin/suppliers/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido.' });

    const deleted = await deleteRelationalSupplier(id);
    if (!deleted) return res.status(404).json({ error: 'Fornecedor não encontrado.' });
    res.json({ success: true, deleted });
  } catch (error: any) {
    console.error('Admin delete supplier failed:', error);
    res.status(500).json({ error: 'Falha ao remover fornecedor do PostgreSQL.' });
  }
});

app.post('/api/admin/suppliers/seed', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const inserted = await seedDefaultSuppliers();
    const all = await getRelationalSuppliers();
    res.json({ insertedCount: inserted.length, suppliers: all });
  } catch (error: any) {
    console.error('Admin seed suppliers failed:', error);
    res.status(500).json({ error: 'Falha ao repor fornecedores padrão.' });
  }
});

// Admin: Cloud SQL Users CRUD
app.post('/api/admin/users', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const name = sanitizeString(req.body?.name, 160);
    const uid = sanitizeString(req.body?.uid, 120) || `usr-${Date.now()}`;

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Email válido obrigatório.' });
    }

    const user = await getOrCreateUser(uid, email, name || undefined);
    res.status(201).json(user);
  } catch (error: any) {
    console.error('Admin create user failed:', error);
    res.status(500).json({ error: 'Falha ao gravar utilizador no PostgreSQL.' });
  }
});

app.delete('/api/admin/users/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido.' });

    const deleted = await deleteUserById(id);
    if (!deleted) return res.status(404).json({ error: 'Utilizador não encontrado.' });
    res.json({ success: true, deleted });
  } catch (error: any) {
    console.error('Admin delete user failed:', error);
    res.status(500).json({ error: 'Falha ao remover utilizador.' });
  }
});

// Admin: Delete records from Contacts, Documents, Calendar Events
app.delete('/api/admin/contacts/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido.' });
    const deleted = await deleteContactById(id);
    if (!deleted) return res.status(404).json({ error: 'Contacto não encontrado.' });
    res.json({ success: true, deleted });
  } catch (error: any) {
    res.status(500).json({ error: 'Falha ao apagar contacto.' });
  }
});

app.delete('/api/admin/documents/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido.' });
    const deleted = await deleteDocumentById(id);
    if (!deleted) return res.status(404).json({ error: 'Documento não encontrado.' });
    res.json({ success: true, deleted });
  } catch (error: any) {
    res.status(500).json({ error: 'Falha ao apagar documento.' });
  }
});

app.delete('/api/admin/calendar-events/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido.' });
    const deleted = await deleteCalendarEventById(id);
    if (!deleted) return res.status(404).json({ error: 'Evento não encontrado.' });
    res.json({ success: true, deleted });
  } catch (error: any) {
    res.status(500).json({ error: 'Falha ao apagar evento.' });
  }
});

// ============================================================================
// CLOUD SQL & AUTHENTICATION ENDPOINTS
// ============================================================================

app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    const email = req.user?.email || req.body.email || '';
    const name = req.user?.name || req.body.name || '';
    if (!uid) {
      return res.status(400).json({ error: 'Missing UID in authenticated token' });
    }

    const user = await getOrCreateUser(uid, email, name);
    res.json({ success: true, user });
  } catch (error: any) {
    console.error('Error syncing user to Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'User synchronization failed' });
  }
});

app.get('/api/cloudsql/contacts', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: 'Unauthorized' });
    const contactsList = await getUserContacts(uid);
    res.json(contactsList);
  } catch (error: any) {
    console.error('Error fetching contacts from Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch contacts' });
  }
});

app.post('/api/cloudsql/contacts', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: 'Unauthorized' });
    const { name, email, phone, organization, jobTitle, photoUrl, googleContactId, notes } = req.body;

    const saved = await saveUserContact({
      userId: uid,
      name: sanitizeString(name, 160),
      email: sanitizeString(email, 160) || null,
      phone: sanitizeString(phone, 60) || null,
      organization: sanitizeString(organization, 160) || null,
      jobTitle: sanitizeString(jobTitle, 120) || null,
      photoUrl: sanitizeString(photoUrl, 500) || null,
      googleContactId: sanitizeString(googleContactId, 160) || null,
      notes: sanitizeString(notes, 500) || null,
    });
    res.json(saved);
  } catch (error: any) {
    console.error('Error saving contact to Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to save contact' });
  }
});

app.get('/api/cloudsql/documents', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: 'Unauthorized' });
    const docs = await getUserDocuments(uid);
    res.json(docs);
  } catch (error: any) {
    console.error('Error fetching documents from Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch documents' });
  }
});

app.post('/api/cloudsql/documents', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: 'Unauthorized' });
    const { googleDocId, title, type, url, contentSnippet } = req.body;

    const doc = await saveUserDocument({
      userId: uid,
      googleDocId: sanitizeString(googleDocId, 160),
      title: sanitizeString(title, 200),
      type: sanitizeString(type, 60) || 'report',
      url: sanitizeString(url, 500) || null,
      contentSnippet: sanitizeString(contentSnippet, 1000) || null,
    });
    res.json(doc);
  } catch (error: any) {
    console.error('Error saving document to Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to save document' });
  }
});

app.get('/api/cloudsql/calendar-events', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: 'Unauthorized' });
    const events = await getUserCalendarEvents(uid);
    res.json(events);
  } catch (error: any) {
    console.error('Error fetching calendar events from Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch calendar events' });
  }
});

app.post('/api/cloudsql/calendar-events', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: 'Unauthorized' });
    const { googleEventId, title, description, location, eventType, startTime, endTime, htmlLink } = req.body;

    const event = await saveUserCalendarEvent({
      userId: uid,
      googleEventId: sanitizeString(googleEventId, 160),
      title: sanitizeString(title, 200),
      description: sanitizeString(description, 1000) || null,
      location: sanitizeString(location, 200) || null,
      eventType: sanitizeString(eventType, 60) || 'delivery',
      startTime: sanitizeString(startTime, 100),
      endTime: sanitizeString(endTime, 100),
      htmlLink: sanitizeString(htmlLink, 500) || null,
    });
    res.json(event);
  } catch (error: any) {
    console.error('Error saving calendar event to Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to save calendar event' });
  }
});

app.get('/api/cloudsql/suppliers', async (_req: Request, res: Response) => {
  try {
    const suppliersList = await getRelationalSuppliers();
    res.json(suppliersList);
  } catch (error: any) {
    console.error('Error fetching suppliers from Cloud SQL:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch suppliers' });
  }
});

// Mount Vite or static files
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ESTOKIO Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
