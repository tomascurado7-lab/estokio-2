import { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';

export type PurchaseStatus = 'rascunho' | 'enviado' | 'parcial' | 'recebido';

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  total: number;
}

export interface PurchaseOrder {
  id: string;
  orderNumber: string;
  supplier: string;
  status: PurchaseStatus;
  items: PurchaseOrderItem[];
  totalValue: number;
  createdAt: string;
  expectedDate: string;
  notes?: string;
  createdBy: string;
}

const DEFAULT_ORDERS: PurchaseOrder[] = [
  {
    id: 'po-101',
    orderNumber: 'ENC-2026-089',
    supplier: 'Hortas do Vale do Infulene',
    status: 'enviado',
    items: [
      { productId: 'prod_1', productName: 'Tomate Maduro', quantity: 25, unit: 'kg', pricePerUnit: 140, total: 3500 },
      { productId: 'prod_2', productName: 'Cebola Roxa Nacional', quantity: 30, unit: 'kg', pricePerUnit: 110, total: 3300 },
    ],
    totalValue: 6800,
    createdAt: '2026-10-29',
    expectedDate: '2026-10-31',
    notes: 'Entregar antes das 10h da manhã para turno de almoço.',
    createdBy: 'Chef Carlos',
  },
  {
    id: 'po-102',
    orderNumber: 'ENC-2026-090',
    supplier: 'Laticínios de Manhiça',
    status: 'rascunho',
    items: [
      { productId: 'prod_14', productName: 'Leite Gordo', quantity: 40, unit: 'l', pricePerUnit: 95, total: 3800 },
      { productId: 'prod_15', productName: 'Queijo Mozzarella', quantity: 15, unit: 'kg', pricePerUnit: 620, total: 9300 },
    ],
    totalValue: 13100,
    createdAt: '2026-10-30',
    expectedDate: '2026-11-02',
    notes: 'Confirmar validade de pelo menos 20 dias.',
    createdBy: 'Chef Carlos',
  },
  {
    id: 'po-100',
    orderNumber: 'ENC-2026-088',
    supplier: 'Cervejas de Moçambique (2M)',
    status: 'recebido',
    items: [
      { productId: 'prod_28', productName: 'Cerveja 2M 330ml', quantity: 120, unit: 'un', pricePerUnit: 70, total: 8400 },
    ],
    totalValue: 8400,
    createdAt: '2026-10-26',
    expectedDate: '2026-10-28',
    notes: 'Receção completa e verificada no Armazém.',
    createdBy: 'Chef Carlos',
  },
];

export function usePurchases() {
  const { products, showToast } = useApp();
  const [orders, setOrders] = useState<PurchaseOrder[]>(() => {
    try {
      const saved = localStorage.getItem('estokio_purchase_orders');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // ignore
    }
    return DEFAULT_ORDERS;
  });

  useEffect(() => {
    localStorage.setItem('estokio_purchase_orders', JSON.stringify(orders));
  }, [orders]);

  // Suggested reorders calculated from critical / low stock products
  const suggestedReorders = useMemo(() => {
    return products
      .filter((p) => p.currentStock <= p.minStock)
      .map((p) => {
        const orderQty = Math.max(1, Math.round(p.minStock * 2 - p.currentStock));
        return {
          product: p,
          suggestedQuantity: orderQty,
          estimatedCost: orderQty * p.pricePerUnit,
          urgency: p.currentStock <= p.minStock * 0.5 ? 'Crítica' : 'Média',
        };
      });
  }, [products]);

  const createOrder = (orderData: Omit<PurchaseOrder, 'id' | 'orderNumber' | 'createdAt'>) => {
    const num = `ENC-2026-${String(orders.length + 91).padStart(3, '0')}`;
    const newOrder: PurchaseOrder = {
      ...orderData,
      id: `po-${Date.now()}`,
      orderNumber: num,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setOrders((prev) => [newOrder, ...prev]);
    showToast(`Ordem ${num} criada com sucesso!`, 'success');
    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: PurchaseStatus) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status } : ord))
    );
    showToast(`Estado da encomenda atualizado para ${status}`, 'info');
  };

  const deleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((ord) => ord.id !== orderId));
    showToast('Ordem de compra removida', 'info');
  };

  return {
    orders,
    suggestedReorders,
    createOrder,
    updateOrderStatus,
    deleteOrder,
  };
}
