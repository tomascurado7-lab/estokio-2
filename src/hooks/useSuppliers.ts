import { useState, useEffect } from 'react';
import { Supplier } from '../types';

export const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-1',
    name: 'Distribuidora Silva',
    contactPerson: 'Carlos Silva',
    phone: '+258 84 312 9081',
    whatsapp: '258843129081',
    leadTimeDays: 1,
    category: 'Carnes, Óleos & Mercearia',
    itemsCount: 42,
    active: true,
    address: 'Av. das Indústrias, Parcela 14, Maputo',
    catalog: [
      { id: 'c-1', name: 'Frango do Campo', unit: 'kg', price: 350 },
      { id: 'c-2', name: 'Óleo de Girassol 5L', unit: 'un', price: 680 },
      { id: 'c-3', name: 'Arroz Basmati 25kg', unit: 'un', price: 1850 },
      { id: 'c-4', name: 'Azeite Extra Virgem 750ml', unit: 'un', price: 420 },
      { id: 'c-5', name: 'Massa Esparguete 500g', unit: 'un', price: 65 }
    ]
  },
  {
    id: 'sup-2',
    name: 'Lacticínios Sul',
    contactPerson: 'Marta Mondlane',
    phone: '+258 82 450 1192',
    whatsapp: '258824501192',
    leadTimeDays: 1,
    category: 'Laticínios & Ovos',
    itemsCount: 18,
    active: true,
    address: 'Bairro da Machava, Estrada Nacional 4, Matola',
    catalog: [
      { id: 'c-6', name: 'Leite Meio-Gordo 1L', unit: 'un', price: 90 },
      { id: 'c-7', name: 'Queijo Prato Fatiado', unit: 'kg', price: 780 },
      { id: 'c-8', name: 'Manteiga com Sal 250g', unit: 'un', price: 145 },
      { id: 'c-9', name: 'Natas de Culinária 1L', unit: 'un', price: 210 },
      { id: 'c-10', name: 'Ovos Frescos (Caixa 30)', unit: 'un', price: 320 }
    ]
  },
  {
    id: 'sup-3',
    name: 'Hortas de Maputo',
    contactPerson: 'Armando Cossa',
    phone: '+258 87 990 4321',
    whatsapp: '258879904321',
    leadTimeDays: 1,
    category: 'Legumes & Hortaliças Frescas',
    itemsCount: 26,
    active: true,
    address: 'Zona Verde, Vale do Infulene, Maputo',
    catalog: [
      { id: 'c-11', name: 'Tomate Fresco', unit: 'kg', price: 120 },
      { id: 'c-12', name: 'Cebola Vermelha', unit: 'kg', price: 95 },
      { id: 'c-13', name: 'Alface Crespa', unit: 'un', price: 35 },
      { id: 'c-14', name: 'Batata Renascença', unit: 'kg', price: 75 },
      { id: 'c-15', name: 'Coentros e Salsa', unit: 'un', price: 25 }
    ]
  },
  {
    id: 'sup-4',
    name: 'Carnes & Mariscos Lda',
    contactPerson: 'Zacarias Tembe',
    phone: '+258 84 881 2234',
    whatsapp: '258848812234',
    leadTimeDays: 2,
    category: 'Mariscos & Cortes Nobres',
    itemsCount: 22,
    active: true,
    address: 'Porto de Pesca de Maputo, Cais 2',
    catalog: [
      { id: 'c-16', name: 'Camarão Tigre de Maputo', unit: 'kg', price: 1450 },
      { id: 'c-17', name: 'Lombo de Novilho', unit: 'kg', price: 890 },
      { id: 'c-18', name: 'Polvo Fresco', unit: 'kg', price: 720 },
      { id: 'c-19', name: 'Lula Limpa Congelada', unit: 'kg', price: 540 }
    ]
  },
  {
    id: 'sup-5',
    name: 'Cervejas de Moçambique (CDM)',
    contactPerson: 'Inácio Macamo',
    phone: '+258 84 772 1009',
    whatsapp: '258847721009',
    leadTimeDays: 2,
    category: 'Cervejas & Refrigerantes',
    itemsCount: 15,
    active: true,
    address: 'Av. 25 de Setembro, Maputo',
    catalog: [
      { id: 'c-20', name: 'Cerveja 2M 330ml (Cx 24)', unit: 'un', price: 1850 },
      { id: 'c-21', name: 'Cerveja Laurentina Preta (Cx 24)', unit: 'un', price: 2280 },
      { id: 'c-22', name: 'Cerveja Laurentina Clara (Cx 24)', unit: 'un', price: 1950 },
      { id: 'c-23', name: 'Água das Pedras 250ml', unit: 'un', price: 45 }
    ]
  },
  {
    id: 'sup-6',
    name: 'Frutas & Polpas Matola',
    contactPerson: 'Helena Ubisse',
    phone: '+258 86 550 9182',
    whatsapp: '258865509182',
    leadTimeDays: 1,
    category: 'Frutas Tropicais & Polpas',
    itemsCount: 12,
    active: true,
    address: 'Estrada Velha da Matola, km 8',
    catalog: [
      { id: 'c-24', name: 'Lima Fresca', unit: 'kg', price: 140 },
      { id: 'c-25', name: 'Maracujá Tropical', unit: 'kg', price: 220 },
      { id: 'c-26', name: 'Polpa de Manga 1kg', unit: 'un', price: 180 }
    ]
  },
  {
    id: 'sup-7',
    name: 'Padaria e Mercearia Costa do Sol',
    contactPerson: 'António Langa',
    phone: '+258 84 102 3344',
    whatsapp: '258841023344',
    leadTimeDays: 1,
    category: 'Pães Artesanais & Farinhas',
    itemsCount: 8,
    active: true,
    address: 'Av. Marginal, Bairro Costa do Sol, Maputo',
    catalog: [
      { id: 'c-27', name: 'Pão Rústico de Fermentação Lenta', unit: 'un', price: 85 },
      { id: 'c-28', name: 'Farinha de Trigo Especial 10kg', unit: 'un', price: 720 }
    ]
  },
  {
    id: 'sup-8',
    name: 'Distribuidora Nacional de Bebidas',
    contactPerson: 'Rui Ferreira',
    phone: '+258 82 991 5566',
    whatsapp: '258829915566',
    leadTimeDays: 3,
    category: 'Vinhos, Licores & Destilados',
    itemsCount: 29,
    active: true,
    address: 'Zona Industrial da Matola, Rua C',
    catalog: [
      { id: 'c-29', name: 'Gin Tanqueray 750ml', unit: 'un', price: 1650 },
      { id: 'c-30', name: 'Vinho Tinto Alentejano 750ml', unit: 'un', price: 580 },
      { id: 'c-31', name: 'Whisky Jameson 1L', unit: 'un', price: 1950 }
    ]
  }
];

export const useSuppliers = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    try {
      const saved = localStorage.getItem('estokio_suppliers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return INITIAL_SUPPLIERS;
  });

  useEffect(() => {
    localStorage.setItem('estokio_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  const addSupplier = (newSupData: Omit<Supplier, 'id'>) => {
    const newSupplier: Supplier = {
      ...newSupData,
      id: `sup-${Date.now()}`
    };
    setSuppliers(prev => [newSupplier, ...prev]);
    return newSupplier;
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    setSuppliers(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteSupplier = (id: string) => {
    setSuppliers(prev => prev.filter(s => s.id !== id));
  };

  const toggleSupplierStatus = (id: string) => {
    setSuppliers(prev => prev.map(s => s.id === id ? { ...s, active: !s.active } : s));
  };

  return {
    suppliers,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    toggleSupplierStatus
  };
};
