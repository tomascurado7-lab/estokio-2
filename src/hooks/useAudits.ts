import { useState, useEffect } from 'react';
import { AuditRecord } from '../types';

export const INITIAL_AUDITS: AuditRecord[] = [
  {
    id: 'audit-today-1',
    title: 'Auditoria Diária de Abertura',
    date: 'Hoje (05 Jul)',
    time: '11:30',
    area: 'Cozinha',
    responsible: 'Chef Rafael',
    totalItems: 14,
    conformeItems: 12,
    discrepancyItems: 2,
    accuracy: 94.2,
    status: 'concluida',
    items: [
      {
        productId: 'tomate',
        name: 'Tomate Fresco',
        unit: 'kg',
        systemStock: 12.0,
        physicalStock: 12.5,
        difference: +0.5,
        status: 'excesso',
        adjusted: false
      },
      {
        productId: 'frango',
        name: 'Frango do Campo',
        unit: 'kg',
        systemStock: 2.8,
        physicalStock: 2.4,
        difference: -0.4,
        status: 'falta',
        adjusted: false
      },
      {
        productId: 'cebola',
        name: 'Cebola Vermelha',
        unit: 'kg',
        systemStock: 8.0,
        physicalStock: 8.0,
        difference: 0,
        status: 'conforme',
        adjusted: true
      },
      {
        productId: 'arroz',
        name: 'Arroz Basmati',
        unit: 'kg',
        systemStock: 15.0,
        physicalStock: 15.0,
        difference: 0,
        status: 'conforme',
        adjusted: true
      },
      {
        productId: 'oleo',
        name: 'Óleo de Girassol',
        unit: 'l',
        systemStock: 10.0,
        physicalStock: 10.0,
        difference: 0,
        status: 'conforme',
        adjusted: true
      }
    ]
  },
  {
    id: 'audit-prev-1',
    title: 'Auditoria Semanal do Bar & Garrafeira',
    date: 'Ontem (04 Jul)',
    time: '23:45',
    area: 'Bar',
    responsible: 'Barista João',
    totalItems: 18,
    conformeItems: 17,
    discrepancyItems: 1,
    accuracy: 97.5,
    status: 'concluida',
    items: [
      {
        productId: 'cerveja-2m',
        name: 'Cerveja 2M',
        unit: 'un',
        systemStock: 36,
        physicalStock: 34,
        difference: -2,
        status: 'falta',
        adjusted: true
      },
      {
        productId: 'cerveja-laurentina-preta',
        name: 'Laurentina Preta',
        unit: 'un',
        systemStock: 12,
        physicalStock: 12,
        difference: 0,
        status: 'conforme',
        adjusted: true
      }
    ]
  }
];

export const useAudits = () => {
  const [audits, setAudits] = useState<AuditRecord[]>(() => {
    try {
      const saved = localStorage.getItem('estokio_audits');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return INITIAL_AUDITS;
  });

  useEffect(() => {
    localStorage.setItem('estokio_audits', JSON.stringify(audits));
  }, [audits]);

  const adjustAuditDiscrepancies = (auditId: string) => {
    let adjustedItems: { productId: string; newStock: number }[] = [];
    setAudits(prev =>
      prev.map(aud => {
        if (aud.id === auditId) {
          const updatedItems = aud.items.map(it => {
            if (it.difference !== 0 && !it.adjusted) {
              adjustedItems.push({ productId: it.productId, newStock: it.physicalStock });
              return { ...it, adjusted: true };
            }
            return it;
          });
          return {
            ...aud,
            discrepancyItems: 0,
            accuracy: 100,
            items: updatedItems
          };
        }
        return aud;
      })
    );
    return adjustedItems;
  };

  const createAudit = (newAudit: Omit<AuditRecord, 'id'>) => {
    const record: AuditRecord = {
      ...newAudit,
      id: `audit-${Date.now()}`
    };
    setAudits(prev => [record, ...prev]);
    return record;
  };

  return {
    audits,
    adjustAuditDiscrepancies,
    createAudit
  };
};
