import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

export type ProductImageStyleKey =
  | 'studio_white'
  | 'light_gray'
  | 'editorial_packaging'
  | 'minimal_angle';

export type CommercialPlan = 'Básico' | 'Pro' | 'Empresa';

export interface DynamicProductPromptInput {
  productName: string;
  brand?: string;
  category?: string;
  variant?: string;
  sizeWeight?: string;
  description?: string;
  style?: ProductImageStyleKey;
}

export interface BuiltProductPrompt {
  prompt: string;
  isIllustrative: boolean;
  illustrativeNotice: string | null;
}

export const PLAN_MONTHLY_IMAGE_LIMITS: Record<CommercialPlan, number> = {
  'Básico': 15,
  'Pro': 100,
  'Empresa': 500,
};

// In-memory monthly usage counter isolated per tenant (restaurantId:YYYY-MM)
const tenantMonthlyUsage = new Map<string, number>();

export function sanitizeTenantId(raw: unknown): string {
  const cleaned = typeof raw === 'string' ? raw.trim().replace(/[^a-zA-Z0-9_-]/g, '') : '';
  return cleaned.slice(0, 64) || 'rest-central';
}

export function normalizePlan(raw: unknown): CommercialPlan {
  if (raw === 'Empresa' || raw === 'Pro' || raw === 'Básico') {
    return raw;
  }
  return 'Pro';
}

function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function getNextMonthResetDate(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return next.toLocaleDateString('pt-PT');
}

export function getTenantQuota(restaurantId: string, plan: CommercialPlan, aiConfigured: boolean) {
  const safeTenant = sanitizeTenantId(restaurantId);
  const key = `${safeTenant}:${getCurrentMonthKey()}`;
  const used = tenantMonthlyUsage.get(key) || 0;
  const limit = PLAN_MONTHLY_IMAGE_LIMITS[plan];
  const remaining = Math.max(0, limit - used);

  return {
    restaurantId: safeTenant,
    plan,
    used,
    limit,
    remaining,
    resetDate: getNextMonthResetDate(),
    aiConfigured,
  };
}

export function incrementTenantQuota(restaurantId: string): number {
  const safeTenant = sanitizeTenantId(restaurantId);
  const key = `${safeTenant}:${getCurrentMonthKey()}`;
  const next = (tenantMonthlyUsage.get(key) || 0) + 1;
  tenantMonthlyUsage.set(key, next);
  return next;
}

const KNOWN_BRAND_PATTERN =
  /\b(coca[\s-]?cola|pepsi|fanta|sprite|mimosa|parmala?t|samsung|apple|iphone|xiaomi|nike|adidas|puma|omo|skip|ariel|persil|dove|nivea|nestl[eé]|heineken|2m|laurentina|super\s?bock|sagres|sony|lg|philips|bosch|hp|dell|lenovo)\b/i;

const STYLE_DIRECTIVES: Record<ProductImageStyleKey, string> = {
  studio_white:
    'Pure clean seamless white studio background (#FFFFFF), bright softbox commercial photography lighting, crisp edges, subtle natural contact shadow beneath the product, front-facing catalog hero composition.',
  light_gray:
    'Very light neutral gray studio backdrop (#F4F6F9), refined diffused commercial studio lighting, soft realistic floor shadow, clean e-commerce catalog look.',
  editorial_packaging:
    'Commercial retail packshot photography on clean off-white studio surface, emphasizing authentic packaging proportions, realistic material textures (matte paper, glossy plastic, brushed metal, glass, or fabric), sharp focus front-to-back.',
  minimal_angle:
    'Slight three-quarter elevated product angle on a pristine light studio background, balanced key and rim studio lighting, soft grounding shadow, zero clutter.',
};

/**
 * Dynamically builds a multi-category commercial product photography prompt
 * with strict anti-hallucination guardrails for brands & labels.
 */
export function buildProductImagePrompt(input: DynamicProductPromptInput): BuiltProductPrompt {
  const cleanName = input.productName.trim().slice(0, 120);
  const cleanBrand = (input.brand || '').trim().slice(0, 60);
  const cleanCategory = (input.category || '').trim().slice(0, 60);
  const cleanVariant = (input.variant || '').trim().slice(0, 60);
  const cleanSize = (input.sizeWeight || '').trim().slice(0, 40);
  const cleanDesc = (input.description || '').trim().slice(0, 220);
  const styleKey: ProductImageStyleKey =
    input.style && STYLE_DIRECTIVES[input.style] ? input.style : 'studio_white';

  const productDescriptorParts: string[] = [cleanName];
  if (cleanBrand && !cleanName.toLowerCase().includes(cleanBrand.toLowerCase())) {
    productDescriptorParts.push(`brand reference: ${cleanBrand}`);
  }
  if (cleanVariant) productDescriptorParts.push(`variant: ${cleanVariant}`);
  if (cleanSize) productDescriptorParts.push(`size/weight: ${cleanSize}`);
  if (cleanCategory) productDescriptorParts.push(`category: ${cleanCategory}`);
  if (cleanDesc) productDescriptorParts.push(`additional visual details: ${cleanDesc}`);

  const subjectLine = productDescriptorParts.join(', ');

  const prompt = [
    `High-resolution commercial e-commerce studio product photograph of: ${subjectLine}.`,
    STYLE_DIRECTIVES[styleKey],
    'The product must be visually recognizable, realistic, centered in the frame with generous clean margin around it, showing appropriate commercial packaging or physical form for its category (e.g., bottle, can, bag, box, device, garment, tool, or sack) whenever applicable.',
    'STRICT ACCURACY RULES: Do NOT invent fake logos, garbled text, random watermarks, promotional stickers, price tags, hands, props, or unnecessary background objects. Keep surfaces clean, authentic, and realistic. If specific trademark packaging details are uncertain, render clean minimalist unbranded/generic packaging representative of the product type rather than fabricating fake brand marks.',
  ].join(' ');

  const hasBrandCue = Boolean(cleanBrand) || KNOWN_BRAND_PATTERN.test(cleanName);

  return {
    prompt,
    isIllustrative: hasBrandCue,
    illustrativeNotice: hasBrandCue
      ? 'Imagem ilustrativa gerada por IA. Como o produto referencia uma marca comercial, verifique se a embalagem corresponde ao produto real antes de guardar.'
      : null,
  };
}

const ALLOWED_IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
};

const MAX_IMAGE_BYTES = 2.5 * 1024 * 1024; // 2.5 MB after client compression

function validateImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export interface PersistProductImageParams {
  dataUrl: string;
  restaurantId: string;
  ownerId?: string;
  productId?: string;
}

export interface PersistProductImageResult {
  imageUrl: string;
  storageProvider: 'supabase' | 'local-tenant-storage';
  sizeBytes: number;
  tenantId: string;
  objectPath: string;
}

/**
 * Persists an approved/uploaded product image to Supabase Storage (if configured)
 * or to isolated per-tenant local server storage with strict path confinement.
 */
export async function persistProductImage(
  params: PersistProductImageParams
): Promise<PersistProductImageResult> {
  const match = /^data:(image\/(?:webp|jpeg|jpg|png));base64,([A-Za-z0-9+/=\s]+)$/.exec(
    params.dataUrl.trim()
  );
  if (!match) {
    throw new Error('Formato de imagem inválido. Utilize WebP, JPEG ou PNG.');
  }

  const mimeType = match[1];
  const ext = ALLOWED_IMAGE_MIME_TO_EXT[mimeType];
  if (!ext) {
    throw new Error('Tipo MIME de imagem não suportado.');
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('A imagem excede o limite máximo permitido (2,5 MB).');
  }

  if (!validateImageMagicBytes(buffer, mimeType)) {
    throw new Error('Conteúdo do ficheiro de imagem inválido ou corrompido.');
  }

  const safeTenant = sanitizeTenantId(params.restaurantId);
  const ownerHash = crypto
    .createHash('sha256')
    .update((params.ownerId || 'owner').toLowerCase())
    .digest('hex')
    .slice(0, 12);
  const safeProdSegment = params.productId
    ? params.productId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32)
    : 'prod';
  const fileName = `${safeProdSegment}-${crypto.randomUUID()}.${ext}`;
  const objectPath = `${safeTenant}/${ownerHash}/${fileName}`;

  // 1. Optional Supabase Storage integration when server env vars are configured
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const supabaseBucket = (process.env.SUPABASE_STORAGE_BUCKET || 'product-images').trim();

  if (supabaseUrl && supabaseKey && supabaseBucket) {
    try {
      const uploadEndpoint = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(
        supabaseBucket
      )}/${objectPath}`;
      const uploadRes = await fetch(uploadEndpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          'Content-Type': mimeType,
          'x-upsert': 'true',
        },
        body: buffer,
      });

      if (uploadRes.ok) {
        const publicUrl = `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(
          supabaseBucket
        )}/${objectPath}`;
        return {
          imageUrl: publicUrl,
          storageProvider: 'supabase',
          sizeBytes: buffer.length,
          tenantId: safeTenant,
          objectPath,
        };
      }
      console.warn('[ProductImageStorage] Supabase Storage upload returned', uploadRes.status);
    } catch (err) {
      console.warn('[ProductImageStorage] Supabase Storage unavailable, falling back to local storage:', err);
    }
  }

  // 2. Existing Safe Stock tenant-isolated server storage with strict path confinement
  const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads', 'products');
  const targetDir = path.resolve(uploadsRoot, safeTenant, ownerHash);
  const targetFile = path.resolve(targetDir, fileName);

  // Strict path traversal boundary check
  if (
    !targetDir.startsWith(uploadsRoot + path.sep) ||
    !targetFile.startsWith(targetDir + path.sep)
  ) {
    throw new Error('Caminho de armazenamento inválido.');
  }

  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(targetFile, buffer);

  return {
    imageUrl: `/uploads/products/${safeTenant}/${ownerHash}/${fileName}`,
    storageProvider: 'local-tenant-storage',
    sizeBytes: buffer.length,
    tenantId: safeTenant,
    objectPath,
  };
}
