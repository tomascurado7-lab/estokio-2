import { useState, useEffect } from 'react';
import { InternalTransfer } from '../types';

export const INITIAL_TRANSFERS: InternalTransfer[] = [
  {
    id: 'tr-1',
    productId: 'tomate',
    productName: 'Tomate Fresco',
    fromArea: 'Armazém',
    toArea: 'Cozinha',
    quantity: 5.0,
    unit: 'kg',
    timestamp: 'Hoje, 09:30',
    responsible: 'Chef Rafael',
    reason: 'Reposição para confeção do almoço'
  },
  {
    id: 'tr-2',
    productId: 'cerveja-2m',
    productName: 'Cerveja 2M',
    fromArea: 'Armazém',
    toArea: 'Bar',
    quantity: 24,
    unit: 'un',
    timestamp: 'Hoje, 08:15',
    responsible: 'Barista João',
    reason: 'Abastecimento dos frigoríficos do balcão'
  },
  {
    id: 'tr-3',
    productId: 'oleo-girassol',
    productName: 'Óleo de Girassol',
    fromArea: 'Armazém',
    toArea: 'Cozinha',
    quantity: 4.0,
    unit: 'l',
    timestamp: 'Ontem, 16:40',
    responsible: 'Cozinheira Amélia',
    reason: 'Fritadeiras da praça quente'
  }
];

export const useTransfers = () => {
  const [transfers, setTransfers] = useState<InternalTransfer[]>(() => {
    try {
      const saved = localStorage.getItem('estokio_transfers');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return INITIAL_TRANSFERS;
  });

  useEffect(() => {
    localStorage.setItem('estokio_transfers', JSON.stringify(transfers));
  }, [transfers]);

  const recordTransfer = (transferData: Omit<InternalTransfer, 'id' | 'timestamp'>) => {
    const now = new Date();
    const timeStr = `Hoje, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newTransfer: InternalTransfer = {
      ...transferData,
      id: `tr-${Date.now()}`,
      timestamp: timeStr
    };
    setTransfers(prev => [newTransfer, ...prev]);
    return newTransfer;
  };

  return {
    transfers,
    recordTransfer
  };
};
