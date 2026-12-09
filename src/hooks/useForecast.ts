import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Product } from '../types';

export interface ProductForecast {
  productId: string;
  productName: string;
  category: string;
  location: string;
  currentStock: number;
  unit: string;
  avgDailyConsumption: number;
  daysUntilStockout: number;
  stockoutRiskNextShift: 'Alto' | 'Médio' | 'Baixo';
  estimatedDeficit: number;
  optimalReorderQty: number;
  reorderCostMT: number;
  supplier: string;
  simulation?: {
    scenario: string;
    projectedDays: number;
    projectedRisk: string;
  };
}

export function useForecast() {
  const { products, wasteRecords, stockLedger } = useApp();

  // Calculate forecasting metrics for each product
  const forecasts = useMemo<Record<string, ProductForecast>>(() => {
    const map: Record<string, ProductForecast> = {};

    products.forEach((p) => {
      // Base consumption rate derived from movements or realistic catalog baseline
      let baseDaily = 1.5;
      const c = p.category.toLowerCase();
      if (c.includes('carne') || c.includes('frango')) baseDaily = 2.4;
      else if (c.includes('legume') || c.includes('horta')) baseDaily = 1.8;
      else if (c.includes('bebida') || c.includes('cerveja')) baseDaily = 8.0;
      else if (c.includes('latic')) baseDaily = 2.0;

      // Weekday factor (Fridays & Saturdays have +40% demand)
      const dayOfWeek = new Date().getDay();
      const weekendMultiplier = (dayOfWeek === 5 || dayOfWeek === 6) ? 1.4 : 1.0;
      const avgDailyConsumption = parseFloat((baseDaily * weekendMultiplier).toFixed(2));

      const daysUntilStockout = avgDailyConsumption > 0
        ? parseFloat((p.currentStock / avgDailyConsumption).toFixed(1))
        : 99;

      let stockoutRiskNextShift: 'Alto' | 'Médio' | 'Baixo' = 'Baixo';
      if (p.currentStock <= p.minStock * 0.6 || daysUntilStockout <= 1.0) {
        stockoutRiskNextShift = 'Alto';
      } else if (p.currentStock <= p.minStock || daysUntilStockout <= 2.5) {
        stockoutRiskNextShift = 'Médio';
      }

      const estimatedDeficit = Math.max(0, parseFloat((p.minStock - p.currentStock).toFixed(1)));
      const optimalReorderQty = Math.max(
        0,
        parseFloat(((p.minStock * 2) - p.currentStock + (avgDailyConsumption * 2)).toFixed(1))
      );
      const reorderCostMT = Math.round(optimalReorderQty * p.pricePerUnit);

      map[p.id] = {
        productId: p.id,
        productName: p.name,
        category: p.category,
        location: p.location,
        currentStock: p.currentStock,
        unit: p.unit,
        avgDailyConsumption,
        daysUntilStockout,
        stockoutRiskNextShift,
        estimatedDeficit,
        optimalReorderQty,
        reorderCostMT,
        supplier: p.supplier
      };
    });

    return map;
  }, [products]);

  // "What-if" scenario simulator
  const simulateScenario = (productId: string, consumptionDeltaPct: number, delayDays: number = 0) => {
    const base = forecasts[productId];
    if (!base) return null;

    const adjustedDaily = base.avgDailyConsumption * (1 + consumptionDeltaPct / 100);
    const effectiveStock = Math.max(0, base.currentStock - (adjustedDaily * delayDays));
    const projectedDays = adjustedDaily > 0 ? parseFloat((effectiveStock / adjustedDaily).toFixed(1)) : 99;
    const projectedRisk = projectedDays <= 1.0 ? 'Alto' : projectedDays <= 2.5 ? 'Médio' : 'Baixo';

    return {
      productName: base.productName,
      consumptionDeltaPct,
      delayDays,
      projectedDays,
      projectedRisk,
      deficit: Math.max(0, (base.currentStock - (adjustedDaily * (delayDays + 2)))).toFixed(1)
    };
  };

  // Critical stockouts list
  const criticalStockouts = useMemo(() => {
    return Object.values(forecasts).filter((f) => f.stockoutRiskNextShift === 'Alto');
  }, [forecasts]);

  return {
    forecasts,
    criticalStockouts,
    simulateScenario
  };
}
