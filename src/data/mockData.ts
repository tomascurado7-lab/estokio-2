import { Product, Task, Delivery, WasteRecord } from '../types';

export const INITIAL_PRODUCTS: Product[] = [
  // ==========================================
  // COZINHA (24 produtos com presença em Cozinha)
  // ==========================================
  {
    id: 'tomate',
    sku: 'LEG-001',
    name: 'Tomate',
    category: 'Legumes',
    unit: 'kg',
    currentStock: 3.2,
    minStock: 8.0,
    location: 'Cozinha',
    status: 'critico',
    expiryDate: 'Amanhã',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 620,
    imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&auto=format&fit=crop',
    lots: [
      { id: 'lot-1', code: 'LOT-TM-2501', quantity: 2.0, expiry: 'Amanhã', status: 'expira_breve' },
      { id: 'lot-2', code: 'LOT-TM-2502', quantity: 1.2, expiry: 'Daqui a 5 dias', status: 'valido' }
    ],
    movements: [
      { id: 'mov-1', type: 'consumo', title: 'Consumo registado', time: 'Hoje, 11:30', amount: -1.5, unit: 'kg', location: 'Cozinha' },
      { id: 'mov-2', type: 'rececao', title: 'Receção de mercadoria', time: 'Ontem, 16:45', amount: 5.0, unit: 'kg', location: 'Entrada' },
      { id: 'mov-3', type: 'consumo', title: 'Consumo registado', time: 'Ontem, 12:10', amount: -2.0, unit: 'kg', location: 'Cozinha' }
    ],
    areaDistribution: [
      { area: 'Cozinha', quantity: 3.2 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'frango',
    sku: 'SKU-4091',
    name: 'Frango',
    category: 'Carnes',
    unit: 'kg',
    currentStock: 2.4,
    minStock: 5.0,
    location: 'Cozinha',
    status: 'critico',
    expiryDate: '08/05/2025',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 350,
    imageUrl: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=600&auto=format&fit=crop',
    lots: [
      { id: 'lot-4', code: 'LOT-FR-409', quantity: 2.4, expiry: 'Em 2 dias', status: 'expira_breve' }
    ],
    movements: [
      { id: 'mov-4', type: 'consumo', title: 'Preparação almoço executivo', time: 'Hoje, 10:15', amount: -3.6, unit: 'kg', location: 'Cozinha' }
    ],
    areaDistribution: [
      { area: 'Cozinha', quantity: 2.4 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'alface',
    sku: 'SKU-3120',
    name: 'Alface',
    category: 'Hortaliças',
    unit: 'un',
    currentStock: 3,
    minStock: 2.8,
    location: 'Cozinha',
    status: 'atencao',
    expiryDate: '10/05/2025',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 80,
    imageUrl: 'https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=600&auto=format&fit=crop',
    lots: [
      { id: 'lot-5', code: 'LOT-ALF-102', quantity: 3, expiry: 'Em 3 dias', status: 'valido' }
    ],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 3 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'cebola',
    sku: 'SKU-8821',
    name: 'Cebola',
    category: 'Legumes',
    unit: 'kg',
    currentStock: 8.0,
    minStock: 5.0,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 110,
    imageUrl: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 8.0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'arroz',
    sku: 'SKU-1055',
    name: 'Arroz',
    category: 'Mercearia Seca',
    unit: 'kg',
    currentStock: 15.0,
    minStock: 10.0,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 95,
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 15.0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'azeite',
    sku: 'SKU-9940',
    name: 'Azeite',
    category: 'Óleos & Condimentos',
    unit: 'un',
    currentStock: 5,
    minStock: 4,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 380,
    imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 5 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'leite-gordo',
    sku: 'SKU-2044',
    name: 'Leite Gordo',
    category: 'Laticínios',
    unit: 'un',
    currentStock: 5,
    minStock: 5,
    location: 'Cozinha',
    status: 'atencao',
    expiryDate: '06/07/2025',
    supplier: 'Lacticínios Sul',
    pricePerUnit: 90,
    imageUrl: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 5 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'camarao-tigre',
    sku: 'SKU-CMR-09',
    name: 'Camarão Tigre',
    category: 'Carnes',
    unit: 'kg',
    currentStock: 4.2,
    minStock: 4.0,
    location: 'Cozinha',
    status: 'atencao',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1450,
    imageUrl: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 4.2 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'queijo-prato',
    sku: 'SKU-QJ-33',
    name: 'Queijo Prato',
    category: 'Laticínios',
    unit: 'kg',
    currentStock: 3.5,
    minStock: 2.5,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Lacticínios Sul',
    pricePerUnit: 420,
    imageUrl: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 3.5 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'lombo-novilho',
    sku: 'SKU-NV-12',
    name: 'Lombo de Novilho',
    category: 'Carnes',
    unit: 'kg',
    currentStock: 8.0,
    minStock: 6.0,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Carnes & Mariscos Lda',
    pricePerUnit: 780,
    imageUrl: 'https://images.unsplash.com/photo-1558030006-450675393462?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 8.0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'batata-reno',
    sku: 'SKU-BAT-18',
    name: 'Batata Reno',
    category: 'Legumes',
    unit: 'kg',
    currentStock: 22.0,
    minStock: 15.0,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 65,
    imageUrl: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 22.0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'cenoura-nacional',
    sku: 'SKU-CEN-04',
    name: 'Cenoura Nacional',
    category: 'Legumes',
    unit: 'kg',
    currentStock: 6.5,
    minStock: 5.0,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 75,
    imageUrl: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 6.5 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'alho-branco',
    sku: 'SKU-ALH-02',
    name: 'Alho Branco',
    category: 'Legumes',
    unit: 'kg',
    currentStock: 1.8,
    minStock: 2.0,
    location: 'Cozinha',
    status: 'critico',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 320,
    imageUrl: 'https://images.unsplash.com/photo-1540148426945-6cf22a6b2383?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 1.8 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'pimento-verde',
    sku: 'SKU-PIM-07',
    name: 'Pimento Verde',
    category: 'Hortaliças',
    unit: 'kg',
    currentStock: 4.0,
    minStock: 3.5,
    location: 'Cozinha',
    status: 'atencao',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 95,
    imageUrl: 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 4.0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'manteiga-sem-sal',
    sku: 'SKU-MANT-01',
    name: 'Manteiga sem Sal',
    category: 'Laticínios',
    unit: 'kg',
    currentStock: 2.5,
    minStock: 3.0,
    location: 'Cozinha',
    status: 'critico',
    supplier: 'Lacticínios Sul',
    pricePerUnit: 360,
    imageUrl: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 2.5 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'farinha-trigo-cz',
    sku: 'SKU-FAR-11',
    name: 'Farinha de Trigo',
    category: 'Mercearia Seca',
    unit: 'kg',
    currentStock: 18.0,
    minStock: 12.0,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 70,
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 18.0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'sal-fino-cz',
    sku: 'SKU-SAL-03',
    name: 'Sal Fino Refinado',
    category: 'Mercearia Seca',
    unit: 'kg',
    currentStock: 8.0,
    minStock: 5.0,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 40,
    imageUrl: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 8.0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'molho-soja',
    sku: 'SKU-SOJ-20',
    name: 'Molho de Soja',
    category: 'Óleos & Condimentos',
    unit: 'un',
    currentStock: 4,
    minStock: 3,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 180,
    imageUrl: 'https://images.unsplash.com/photo-1584947960359-0d3e52e4fc18?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 4 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'vinagre-branco',
    sku: 'SKU-VIN-08',
    name: 'Vinagre Branco',
    category: 'Óleos & Condimentos',
    unit: 'un',
    currentStock: 6,
    minStock: 4,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 95,
    imageUrl: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 6 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'polvo-congelado',
    sku: 'SKU-POLV-15',
    name: 'Polvo de Inhambane',
    category: 'Carnes',
    unit: 'kg',
    currentStock: 3.0,
    minStock: 4.0,
    location: 'Cozinha',
    status: 'critico',
    supplier: 'Carnes & Mariscos Lda',
    pricePerUnit: 920,
    imageUrl: 'https://images.unsplash.com/photo-1545659813-49115cb7b731?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 3.0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'picanha-bovina',
    sku: 'SKU-PIC-05',
    name: 'Picanha Bovina',
    category: 'Carnes',
    unit: 'kg',
    currentStock: 7.5,
    minStock: 6.5,
    location: 'Cozinha',
    status: 'atencao',
    supplier: 'Carnes & Mariscos Lda',
    pricePerUnit: 890,
    imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 7.5 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'cogumelos-paris',
    sku: 'SKU-COG-09',
    name: 'Cogumelos Paris',
    category: 'Hortaliças',
    unit: 'kg',
    currentStock: 2.2,
    minStock: 2.0,
    location: 'Cozinha',
    status: 'atencao',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 480,
    imageUrl: 'https://images.unsplash.com/photo-1504472478235-9bc48ba4d60f?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 2.2 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'coentros-frescos',
    sku: 'SKU-COE-01',
    name: 'Coentros Frescos',
    category: 'Hortaliças',
    unit: 'un',
    currentStock: 6,
    minStock: 4,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 45,
    imageUrl: 'https://images.unsplash.com/photo-1598512752271-33f913a5af13?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 6 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'natas-culinaria',
    sku: 'SKU-NAT-06',
    name: 'Natas de Culinária',
    category: 'Laticínios',
    unit: 'un',
    currentStock: 8,
    minStock: 6,
    location: 'Cozinha',
    status: 'normal',
    supplier: 'Lacticínios Sul',
    pricePerUnit: 120,
    imageUrl: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 8 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 0 }
    ]
  },

  // ==========================================
  // BAR (14 produtos no Bar)
  // ==========================================
  {
    id: 'cerveja-2m',
    sku: 'SKU-2M-01',
    name: 'Cerveja 2M (330ml)',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 48,
    minStock: 30,
    location: 'Bar',
    status: 'normal',
    supplier: 'Cervejas de Moçambique',
    pricePerUnit: 85,
    imageUrl: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 48 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'cerveja-laurentina-preta',
    sku: 'SKU-LP-02',
    name: 'Cerveja Laurentina Preta',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 12,
    minStock: 24,
    location: 'Bar',
    status: 'critico',
    supplier: 'Cervejas de Moçambique',
    pricePerUnit: 95,
    imageUrl: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 12 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'cerveja-laurentina-clara',
    sku: 'SKU-LC-03',
    name: 'Cerveja Laurentina Clara',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 36,
    minStock: 24,
    location: 'Bar',
    status: 'normal',
    supplier: 'Cervejas de Moçambique',
    pricePerUnit: 90,
    imageUrl: 'https://images.unsplash.com/photo-1618886614638-80e3c15cd819?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 36 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'agua-pedras-salgadas',
    sku: 'SKU-AGP-04',
    name: 'Água das Pedras Salgadas 250ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 20,
    minStock: 24,
    location: 'Bar',
    status: 'critico',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 110,
    imageUrl: 'https://images.unsplash.com/photo-1559839914-17aae19cec71?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 20 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'gin-tanqueray',
    sku: 'SKU-GIN-05',
    name: 'Gin Tanqueray London Dry 750ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 3,
    minStock: 2,
    location: 'Bar',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1850,
    imageUrl: 'https://images.unsplash.com/photo-1527061011665-3652c757a4d4?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 3 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'whisky-jameson',
    sku: 'SKU-WHI-06',
    name: 'Whisky Jameson Irish 750ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 2,
    minStock: 2,
    location: 'Bar',
    status: 'atencao',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1650,
    imageUrl: 'https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 2 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'vodka-absolut',
    sku: 'SKU-VOD-07',
    name: 'Vodka Absolut 750ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 4,
    minStock: 2,
    location: 'Bar',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1250,
    imageUrl: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 4 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'rum-barcelo',
    sku: 'SKU-RUM-08',
    name: 'Rum Barceló Añejo 750ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 1,
    minStock: 2,
    location: 'Bar',
    status: 'critico',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1350,
    imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 1 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'coca-cola-lata',
    sku: 'SKU-COC-09',
    name: 'Coca-Cola Original 330ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 54,
    minStock: 36,
    location: 'Bar',
    status: 'normal',
    supplier: 'Cervejas de Moçambique',
    pricePerUnit: 60,
    imageUrl: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 54 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'tonica-schweppes',
    sku: 'SKU-TON-10',
    name: 'Água Tónica Schweppes 330ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 18,
    minStock: 16,
    location: 'Bar',
    status: 'atencao',
    supplier: 'Cervejas de Moçambique',
    pricePerUnit: 70,
    imageUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 18 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'vinho-tinto-douro',
    sku: 'SKU-VINH-11',
    name: 'Vinho Tinto Reserva Douro 750ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 10,
    minStock: 8,
    location: 'Bar',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 980,
    imageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 10 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'vinho-verde-branco',
    sku: 'SKU-VINH-12',
    name: 'Vinho Branco Vinho Verde 750ml',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 8,
    minStock: 6,
    location: 'Bar',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 750,
    imageUrl: 'https://images.unsplash.com/photo-1584916201218-f4242ceb4809?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 8 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'sumo-compal-laranja',
    sku: 'SKU-SUM-13',
    name: 'Sumo Compal Laranja 1L',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 14,
    minStock: 10,
    location: 'Bar',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 145,
    imageUrl: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 14 },
      { area: 'Armazém', quantity: 0 }
    ]
  },
  {
    id: 'xarope-monin-acucar',
    sku: 'SKU-MON-14',
    name: 'Xarope Monin Açúcar de Cana 1L',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 2,
    minStock: 2,
    location: 'Bar',
    status: 'atencao',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 890,
    imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 2 },
      { area: 'Armazém', quantity: 0 }
    ]
  },

  // ==========================================
  // ARMAZÉM (14 produtos no Armazém)
  // ==========================================
  {
    id: 'saco-arroz-25kg',
    sku: 'SKU-ARM-01',
    name: 'Saco Arroz Basmati 25kg',
    category: 'Mercearia Seca',
    unit: 'un',
    currentStock: 8,
    minStock: 5,
    location: 'Armazém',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 2250,
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 8 }
    ]
  },
  {
    id: 'farinha-trigo-25kg',
    sku: 'SKU-ARM-02',
    name: 'Farinha de Trigo Tipo 65 25kg',
    category: 'Mercearia Seca',
    unit: 'un',
    currentStock: 6,
    minStock: 4,
    location: 'Armazém',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1650,
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 6 }
    ]
  },
  {
    id: 'oleo-girassol-20l',
    sku: 'SKU-ARM-03',
    name: 'Óleo Vegetal Girassol 20L',
    category: 'Óleos & Condimentos',
    unit: 'un',
    currentStock: 2,
    minStock: 3,
    location: 'Armazém',
    status: 'critico',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 2400,
    imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 2 }
    ]
  },
  {
    id: 'acucar-cristal-25kg',
    sku: 'SKU-ARM-04',
    name: 'Açúcar Cristal Branco 25kg',
    category: 'Mercearia Seca',
    unit: 'un',
    currentStock: 4,
    minStock: 3.5,
    location: 'Armazém',
    status: 'atencao',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1850,
    imageUrl: 'https://images.unsplash.com/photo-1581441363689-1f3c3c414635?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 4 }
    ]
  },
  {
    id: 'sal-grosso-25kg',
    sku: 'SKU-ARM-05',
    name: 'Sal Grosso Marinho 25kg',
    category: 'Mercearia Seca',
    unit: 'un',
    currentStock: 5,
    minStock: 2,
    location: 'Armazém',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 650,
    imageUrl: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 5 }
    ]
  },
  {
    id: 'azeite-galo-5l',
    sku: 'SKU-ARM-06',
    name: 'Azeite Virgem Extra Galo 5L',
    category: 'Óleos & Condimentos',
    unit: 'un',
    currentStock: 3,
    minStock: 4,
    location: 'Armazém',
    status: 'critico',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 2950,
    imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 3 }
    ]
  },
  {
    id: 'guardanapos-cx-5000',
    sku: 'SKU-ARM-07',
    name: 'Caixa Guardanapos Mesa 5000un',
    category: 'Mercearia Seca',
    unit: 'un',
    currentStock: 12,
    minStock: 6,
    location: 'Armazém',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1400,
    imageUrl: 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 12 }
    ]
  },
  {
    id: 'detergente-industrial-20l',
    sku: 'SKU-ARM-08',
    name: 'Detergente Desengordurante 20L',
    category: 'Óleos & Condimentos',
    unit: 'un',
    currentStock: 2,
    minStock: 2,
    location: 'Armazém',
    status: 'atencao',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1850,
    imageUrl: 'https://images.unsplash.com/photo-1585832770485-e68a5dbfad52?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 2 }
    ]
  },
  {
    id: 'pelicula-aderente-300m',
    sku: 'SKU-ARM-09',
    name: 'Película Aderente Rolo 300m',
    category: 'Mercearia Seca',
    unit: 'un',
    currentStock: 5,
    minStock: 3,
    location: 'Armazém',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 450,
    imageUrl: 'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 5 }
    ]
  },
  {
    id: 'papel-aluminio-100m',
    sku: 'SKU-ARM-10',
    name: 'Papel Alumínio Forte 100m',
    category: 'Mercearia Seca',
    unit: 'un',
    currentStock: 4,
    minStock: 2,
    location: 'Armazém',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 520,
    imageUrl: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 4 }
    ]
  },
  {
    id: 'saco-batata-25kg',
    sku: 'SKU-ARM-11',
    name: 'Saco Batata Vermelha 25kg',
    category: 'Legumes',
    unit: 'un',
    currentStock: 3,
    minStock: 4,
    location: 'Armazém',
    status: 'critico',
    supplier: 'Hortas de Maputo',
    pricePerUnit: 1450,
    imageUrl: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 3 }
    ]
  },
  {
    id: 'cx-frango-congelado-15kg',
    sku: 'SKU-ARM-12',
    name: 'Caixa Frango Congelado 15kg',
    category: 'Carnes',
    unit: 'un',
    currentStock: 4,
    minStock: 3.5,
    location: 'Armazém',
    status: 'atencao',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 3800,
    imageUrl: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 4 }
    ]
  },
  {
    id: 'grao-bico-10kg',
    sku: 'SKU-ARM-13',
    name: 'Saco Grão de Bico Seco 10kg',
    category: 'Mercearia Seca',
    unit: 'un',
    currentStock: 6,
    minStock: 3,
    location: 'Armazém',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 1200,
    imageUrl: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e0?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 6 }
    ]
  },
  {
    id: 'cafe-grao-bar-5kg',
    sku: 'SKU-ARM-14',
    name: 'Café em Grão Lote Bar 5kg',
    category: 'Bebidas',
    unit: 'un',
    currentStock: 5,
    minStock: 3,
    location: 'Armazém',
    status: 'normal',
    supplier: 'Distribuidora Silva',
    pricePerUnit: 3400,
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop',
    lots: [],
    movements: [],
    areaDistribution: [
      { area: 'Cozinha', quantity: 0 },
      { area: 'Bar', quantity: 0 },
      { area: 'Armazém', quantity: 5 }
    ]
  }
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Receber encomenda Distribuidora Silva',
    description: 'Fornecedor em conferência no armazém • 14 itens',
    timeSlot: '09:30 – 11:00',
    urgency: 'Alta',
    category: 'prioridade_alta',
    assignee: 'Chef Rafael',
    status: 'pendente',
    icon: 'local_shipping',
    location: 'Armazém Central',
    targetRoute: 'reception'
  },
  {
    id: 'task-2',
    title: 'Repor Frango na Cozinha',
    description: 'Stock em nível crítico: 2,4 kg (Mín: 5 kg)',
    timeSlot: 'Imediato',
    urgency: 'Alta',
    category: 'prioridade_alta',
    assignee: 'Sub-chefe João',
    status: 'critico',
    icon: 'inventory_2',
    location: 'Cozinha Central',
    targetRoute: 'stock'
  },
  {
    id: 'task-3',
    title: 'Contagem de Stock – Câmara Frigorífica',
    description: 'Carnes, mariscos e polpas • 8 de 18 contados',
    timeSlot: '10:00 – 12:00',
    urgency: 'Média',
    category: 'rotina_manha',
    assignee: 'Chef Rafael',
    status: 'concluida',
    icon: 'ac_unit',
    location: 'Câmara Fria',
    targetRoute: 'count_stock'
  },
  {
    id: 'task-4',
    title: 'Verificar Validade de Frescos',
    description: '4 itens expiram em 2 dias (Alface, Tomate)',
    timeSlot: 'Até 12:00',
    urgency: 'Média',
    category: 'rotina_manha',
    assignee: 'Equipa Cozinha',
    status: 'concluida',
    icon: 'event_repeat',
    location: 'Cozinha Central',
    targetRoute: 'stock'
  },
  {
    id: 'task-5',
    title: 'Higienização das Bancadas & Superfícies',
    description: 'Protocolo APPCC de abertura do turno de almoço',
    timeSlot: '08:30 – 09:30',
    urgency: 'Média',
    category: 'rotina_manha',
    assignee: 'Sub-chefe João',
    status: 'concluida',
    icon: 'cleaning_services',
    location: 'Cozinha Central'
  },
  {
    id: 'task-6',
    title: 'Conferência de Temperatura das Arcas',
    description: 'Arcas frias a -18°C e frigoríficos a +3°C conformes',
    timeSlot: '09:00',
    urgency: 'Baixa',
    category: 'rotina_manha',
    assignee: 'Chef Rafael',
    status: 'concluida',
    icon: 'thermostat',
    location: 'Armazém Central'
  },
  {
    id: 'task-7',
    title: 'Registo de Desperdício do Almoço',
    description: 'Balanço de quebras • Cozinha & Bar',
    timeSlot: '15:30',
    urgency: 'Média',
    category: 'rotina_tarde',
    assignee: 'Chef Rafael',
    status: 'agendada',
    icon: 'delete_sweep',
    location: 'Cozinha Central',
    targetRoute: 'waste'
  }
];

export const INITIAL_DELIVERIES: Delivery[] = [
  {
    id: 'del-1',
    guideNumber: 'FT-2025/89',
    supplier: 'Distribuidora Silva',
    category: 'Produtos Frescos & Mercearia',
    itemsCount: 14,
    totalAmount: 4850,
    date: 'Hoje',
    time: '10:45',
    vehicle: 'Veículo refrigerado nº 04 (Matrícula: AB-92-MC)',
    driver: 'Carlos Mondlane',
    status: 'em_conferencia',
    items: [
      { id: 'item-1', name: 'Tomate Fresco', category: 'Legumes frescos', expected: 10, received: 10, unit: 'kg', checked: true, temperature: '3.2 °C', batchExpiry: 'Amanhã' },
      { id: 'item-2', name: 'Frango do Campo', category: 'Carnes congeladas', expected: 8, received: 8, unit: 'kg', checked: true, temperature: '-18.0 °C', batchExpiry: 'Em 2 dias' },
      { id: 'item-3', name: 'Azeite Extra Virgem', category: 'Mercearia fina', expected: 3, received: 3, unit: 'un', checked: true, temperature: '18.0 °C', batchExpiry: '15/12/2025' },
      { id: 'item-4', name: 'Cebola Roxa Nacional', category: 'Legumes', expected: 8, received: 0, unit: 'kg', checked: false },
      { id: 'item-5', name: 'Alho Seco', category: 'Legumes', expected: 4, received: 0, unit: 'kg', checked: false },
      { id: 'item-6', name: 'Pimento Verde', category: 'Legumes', expected: 5, received: 0, unit: 'kg', checked: false },
      { id: 'item-7', name: 'Batata Renova', category: 'Legumes', expected: 20, received: 0, unit: 'kg', checked: false },
      { id: 'item-8', name: 'Cenoura Fresca', category: 'Legumes', expected: 6, received: 0, unit: 'kg', checked: false },
      { id: 'item-9', name: 'Arroz Basmati 5kg', category: 'Mercearia', expected: 4, received: 0, unit: 'un', checked: false },
      { id: 'item-10', name: 'Massa Esparguete 1kg', category: 'Mercearia', expected: 10, received: 0, unit: 'un', checked: false },
      { id: 'item-11', name: 'Farinha Trigo Tipo 65', category: 'Mercearia', expected: 5, received: 0, unit: 'kg', checked: false },
      { id: 'item-12', name: 'Açúcar Moreno 1kg', category: 'Mercearia', expected: 6, received: 0, unit: 'un', checked: false },
      { id: 'item-13', name: 'Sal Marinho Fino', category: 'Condimentos', expected: 5, received: 0, unit: 'un', checked: false },
      { id: 'item-14', name: 'Vinagre de Vinho Branco', category: 'Condimentos', expected: 4, received: 0, unit: 'un', checked: false }
    ]
  },
  {
    id: 'del-2',
    guideNumber: 'ENC-9921',
    supplier: 'Lacticínios Sul',
    category: 'Frio / Laticínios',
    itemsCount: 6,
    totalAmount: 3200,
    date: 'Hoje',
    time: '14:00',
    vehicle: 'Furgão Frio 02 (Matrícula: MP-41-88)',
    driver: 'Alberto Sitoe',
    status: 'agendada',
    items: [
      { id: 'item-201', name: 'Leite Gordo Pasteurizado', category: 'Laticínios', expected: 20, received: 0, unit: 'un', checked: false },
      { id: 'item-202', name: 'Manteiga com Sal 250g', category: 'Laticínios', expected: 10, received: 0, unit: 'kg', checked: false },
      { id: 'item-203', name: 'Queijo Mozzarella Barra', category: 'Laticínios', expected: 8, received: 0, unit: 'kg', checked: false },
      { id: 'item-204', name: 'Queijo Gouda Fatiado', category: 'Laticínios', expected: 5, received: 0, unit: 'kg', checked: false },
      { id: 'item-205', name: 'Iogurte Natural 1L', category: 'Laticínios', expected: 12, received: 0, unit: 'un', checked: false },
      { id: 'item-206', name: 'Natas de Culinária 1L', category: 'Laticínios', expected: 6, received: 0, unit: 'un', checked: false }
    ]
  },
  {
    id: 'del-3',
    guideNumber: 'ENC-9925',
    supplier: 'Hortas do Vale do Infulene',
    category: 'Hortícolas Locais',
    itemsCount: 10,
    totalAmount: 1800,
    date: 'Hoje',
    time: '16:30',
    vehicle: 'Pick-up Térmica 01 (Matrícula: AF-18-MC)',
    driver: 'Armando Guambe',
    status: 'agendada',
    items: [
      { id: 'item-301', name: 'Couve Tronchuda', category: 'Hortaliças', expected: 15, received: 0, unit: 'kg', checked: false },
      { id: 'item-302', name: 'Espinafre Fresco', category: 'Hortaliças', expected: 8, received: 0, unit: 'kg', checked: false },
      { id: 'item-303', name: 'Coentros Frescos', category: 'Ervas', expected: 10, received: 0, unit: 'un', checked: false }
    ]
  },
  {
    id: 'del-4',
    guideNumber: 'FT-2025/84',
    supplier: 'Hortas de Maputo',
    category: 'Hortícolas Locais',
    itemsCount: 8,
    totalAmount: 2100,
    date: 'Ontem',
    time: '09:30',
    vehicle: 'Carrinha Pick-up (Matrícula: AB-12-MK)',
    driver: 'Mário Cossa',
    status: 'concluida',
    items: [
      { id: 'item-401', name: 'Cebola Roxa', category: 'Legumes', expected: 15, received: 15, unit: 'kg', checked: true },
      { id: 'item-402', name: 'Alface Crespa', category: 'Hortaliças', expected: 12, received: 12, unit: 'un', checked: true }
    ]
  },
  {
    id: 'del-5',
    guideNumber: 'FT-2025/81',
    supplier: 'Carnes & Mariscos Lda',
    category: 'Proteínas & Congelados',
    itemsCount: 12,
    totalAmount: 8300,
    date: '03/07/2025',
    time: '11:15',
    vehicle: 'Camião Congelador 01 (Matrícula: MC-77-89)',
    driver: 'Fernando Zandamela',
    status: 'com_discrepancia',
    discrepancyNote: '−2 kg camarão (Quebra)',
    items: [
      { id: 'item-501', name: 'Camarão Tigre', category: 'Mariscos', expected: 10, received: 8, unit: 'kg', checked: true, discrepancyType: 'Falta', discrepancyQty: 2, discrepancyNote: 'Caixa danificada na cadeia de frio' },
      { id: 'item-502', name: 'Lombo de Novilho', category: 'Carnes', expected: 15, received: 15, unit: 'kg', checked: true }
    ]
  },
  {
    id: 'del-6',
    guideNumber: 'FT-2025/76',
    supplier: 'Cervejas de Moçambique',
    category: 'Bebidas & Balcão',
    itemsCount: 24,
    totalAmount: 5200,
    date: '02/07/2025',
    time: '15:00',
    vehicle: 'Camião Distribuição 03 (Matrícula: AB-55-MC)',
    driver: 'Mateus Manhiça',
    status: 'concluida',
    items: [
      { id: 'item-601', name: 'Cerveja 2M 330ml', category: 'Bebidas', expected: 48, received: 48, unit: 'un', checked: true },
      { id: 'item-602', name: 'Laurentina Preta 330ml', category: 'Bebidas', expected: 24, received: 24, unit: 'un', checked: true }
    ]
  }
];

export const INITIAL_WASTE: WasteRecord[] = [
  {
    id: 'w-1',
    productId: 'tomate',
    productName: 'Tomate',
    quantity: 2.0,
    unit: 'kg',
    reason: 'Expirado',
    cost: 1240,
    timestamp: 'Hoje, 09:40',
    location: 'Cozinha Central'
  }
];
