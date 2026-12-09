export type StockStatus = 'normal' | 'critico' | 'atencao';

export interface ProductLot {
  id: string;
  code: string;
  quantity: number;
  expiry: string;
  status: 'valido' | 'expira_breve' | 'expirado';
}

export interface ProductMovement {
  id: string;
  type: 'consumo' | 'rececao' | 'desperdicio' | 'transferencia';
  title: string;
  time: string;
  amount: number;
  unit: string;
  location: string;
}

export interface AreaDistribution {
  area: 'Cozinha' | 'Bar' | 'Armazém';
  quantity: number;
}

export type ProductImageStyle =
  | 'studio_white'
  | 'light_gray'
  | 'editorial_packaging'
  | 'minimal_angle';

export interface ProductImagePromptInput {
  productName: string;
  brand?: string;
  category?: string;
  variant?: string;
  sizeWeight?: string;
  description?: string;
  style?: ProductImageStyle;
}

export interface AIImageQuotaInfo {
  restaurantId: string;
  plan: 'Básico' | 'Pro' | 'Empresa';
  used: number;
  limit: number;
  remaining: number;
  resetDate: string;
  aiConfigured: boolean;
}

export const ALL_PRODUCT_CATEGORIES = [
  'Alimentos',
  'Bebidas',
  'Legumes',
  'Carnes',
  'Hortaliças',
  'Mercearia Seca',
  'Óleos & Condimentos',
  'Laticínios',
  'Eletrónicos',
  'Vestuário',
  'Cosméticos',
  'Materiais de Construção',
  'Produtos Domésticos',
  'Outros',
] as const;

export interface Product {
  id: string;
  sku: string;
  name: string;
  category:
    | 'Legumes'
    | 'Carnes'
    | 'Hortaliças'
    | 'Mercearia Seca'
    | 'Óleos & Condimentos'
    | 'Bebidas'
    | 'Laticínios'
    | 'Alimentos'
    | 'Eletrónicos'
    | 'Vestuário'
    | 'Cosméticos'
    | 'Materiais de Construção'
    | 'Produtos Domésticos'
    | 'Outros'
    | string;
  unit: 'kg' | 'un' | 'g' | 'l' | 'ml' | 'cx' | 'pct' | string;
  currentStock: number;
  minStock: number;
  location: 'Cozinha' | 'Bar' | 'Armazém';
  status: StockStatus;
  expiryDate?: string;
  supplier: string;
  pricePerUnit: number; // in MT
  imageUrl: string;
  brand?: string;
  variant?: string;
  sizeWeight?: string;
  description?: string;
  imageSource?: 'ai' | 'upload' | 'url' | 'default';
  imageIllustrative?: boolean;
  ownerId?: string;
  lots: ProductLot[];
  movements: ProductMovement[];
  areaDistribution: AreaDistribution[];
  restaurantId?: string;
}

export interface Task {
  id: string;
  restaurantId?: string;
  title: string;
  description: string;
  timeSlot: string;
  urgency: 'Alta' | 'Média' | 'Baixa';
  category: 'prioridade_alta' | 'rotina_manha' | 'rotina_tarde' | 'Receção' | 'Contagem' | 'Validade' | 'Desperdício' | 'Limpeza' | 'Manutenção' | 'Outra' | string;
  assignee: string;
  status: 'pendente' | 'em_curso' | 'concluida' | 'agendada' | 'critico' | 'atrasada';
  icon: string;
  location?: string;
  dueDate?: string;
  targetRoute?: 'reception' | 'count_stock' | 'waste' | 'stock' | string;
}

export interface DeliveryItem {
  id: string;
  name: string;
  category: string;
  expected: number;
  received: number;
  unit: string;
  checked: boolean;
  unitPrice?: number;
  temperature?: string;
  batchExpiry?: string;
  photoUrl?: string;
  discrepancyType?: 'Falta' | 'Excesso' | 'Produto danificado' | 'Fora da validade' | 'Temperatura incorreta' | 'Produto errado';
  discrepancyQty?: number;
  discrepancyNote?: string;
}

export interface Delivery {
  id: string;
  restaurantId?: string;
  guideNumber: string;
  supplier: string;
  category: string;
  itemsCount: number;
  totalAmount: number;
  date: string;
  time: string;
  vehicle: string;
  driver: string;
  status: 'em_conferencia' | 'agendada' | 'concluida' | 'com_discrepancia';
  discrepancyNote?: string;
  items: DeliveryItem[];
}

export type WasteReason = 'Expirado' | 'Danificado' | 'Queima na confeção' | 'Contaminação' | 'Erro de preparo' | 'Devolução' | 'Outro';

export interface WasteRecord {
  id: string;
  restaurantId?: string;
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  reason: WasteReason | string;
  cost: number;
  timestamp: string;
  location: string;
  note?: string;
  evidencePhoto?: string;
  requiresAudit?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'critico' | 'validade' | 'rececao' | 'info';
  time: string;
  read: boolean;
  actionUrl?: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export type QuickActionModalType = 'nova_venda' | 'novo_produto' | 'entrada' | 'saida' | 'desperdicio' | 'nova_tarefa' | null;

export interface SupplierCatalogItem {
  id: string;
  name: string;
  unit: string;
  price: number;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  leadTimeDays: number;
  category: string;
  itemsCount: number;
  active: boolean;
  address: string;
  catalog: SupplierCatalogItem[];
}

export interface InternalTransfer {
  id: string;
  productId: string;
  productName: string;
  fromArea: 'Cozinha' | 'Bar' | 'Armazém';
  toArea: 'Cozinha' | 'Bar' | 'Armazém';
  quantity: number;
  unit: string;
  timestamp: string;
  responsible: string;
  reason?: string;
}

export interface AuditItem {
  productId: string;
  name: string;
  unit: string;
  systemStock: number;
  physicalStock: number;
  difference: number;
  status: 'conforme' | 'excesso' | 'falta';
  adjusted: boolean;
  reason?: string;
  note?: string;
  skipped?: boolean;
  valueDiff?: number;
  category?: string;
  location?: string;
  imageUrl?: string;
}

export interface AuditRecord {
  id: string;
  title: string;
  date: string;
  time: string;
  area: 'Cozinha' | 'Bar' | 'Armazém' | 'Geral';
  responsible: string;
  totalItems: number;
  conformeItems: number;
  discrepancyItems: number;
  accuracy: number;
  status: 'concluida' | 'em_curso';
  items: AuditItem[];
}

export interface TeamMember {
  id: string;
  name: string;
  role: 'Chef Executivo' | 'Sub-Chef' | 'Cozinheiro' | 'Barista' | 'Gerente' | 'Gestor de Compras';
  email: string;
  phone: string;
  avatarUrl: string;
  status: 'ativo' | 'convidado';
  permissions: {
    stock: { view: boolean; edit: boolean; approve: boolean };
    receptions: { view: boolean; edit: boolean; approve: boolean };
    waste: { view: boolean; edit: boolean; approve: boolean };
    reports: { view: boolean; edit: boolean; approve: boolean };
  };
}

export interface AppProfile {
  name: string;
  role: string;
  email: string;
  avatarUrl: string;
  plan: 'Básico' | 'Pro' | 'Empresa';
  planExpiresDays: number;
  planRenewalDate: string;
}

export interface AppSettings {
  currency: 'MT' | 'USD' | 'EUR' | 'ZAR';
  currencySymbol: string;
  unitSystem: 'metric' | 'imperial';
  posConnected: boolean;
  posLastSync: string;
  integrations: {
    posCentral: boolean;
    whatsappAlerts: boolean;
    emailAccounting: boolean;
  };
  wasteToleranceTarget: number;
}
