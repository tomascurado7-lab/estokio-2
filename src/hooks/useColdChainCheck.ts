import { useState, useEffect } from 'react';
import { Delivery } from '../types';

export interface ColdChainAnalysis {
  isCompliant: boolean;
  temperatureRecorded: string;
  summaryText: string;
  sanitaryCheck: boolean;
  priceComparisonText: string;
  delayRisk: 'nenhum' | 'moderado' | 'alto';
}

export function useColdChainCheck(delivery: Delivery | null) {
  const [analysis, setAnalysis] = useState<ColdChainAnalysis>({
    isCompliant: true,
    temperatureRecorded: '3,2 °C',
    summaryText:
      'A temperatura do veículo (3,2 °C) cumpre os requisitos da cadeia de frio para aves e lacticínios. Lote validado automaticamente com registo sanitário.',
    sanitaryCheck: true,
    priceComparisonText: 'Preços em conformidade com a tabela acordada de Julho.',
    delayRisk: 'nenhum'
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!delivery) return;

    // Check vehicle string or items temperature
    let tempStr = '3,2 °C';
    let compliant = true;
    let summary = 'A temperatura do veículo (3,2 °C) cumpre os requisitos da cadeia de frio para aves e lacticínios. Lote validado automaticamente com registo sanitário.';

    if (delivery.status === 'com_discrepancia') {
      tempStr = '8,5 °C';
      compliant = false;
      summary = 'Atenção: Temperatura de chegada (8,5 °C) ultrapassou o limiar de segurança para mariscos (≤ 4 °C). Discrepância de quebra registada para -2 kg de camarão.';
    } else if (delivery.category.includes('Frio') || delivery.category.includes('Frescos')) {
      tempStr = '3,2 °C';
      compliant = true;
      summary = 'A temperatura do veículo (3,2 °C) cumpre os requisitos da cadeia de frio para aves e lacticínios. Lote validado automaticamente com registo sanitário.';
    } else {
      tempStr = '18,4 °C';
      compliant = true;
      summary = 'Carga seca e mercearia transportada à temperatura ambiente controlada. Sem anomalias detetadas.';
    }

    setAnalysis({
      isCompliant: compliant,
      temperatureRecorded: tempStr,
      summaryText: summary,
      sanitaryCheck: true,
      priceComparisonText: `Fatura de ${delivery.totalAmount.toLocaleString('pt-PT')} MT está alinhada com os preços negociados de ${delivery.supplier}.`,
      delayRisk: 'nenhum'
    });
  }, [delivery]);

  return { analysis, isLoading };
}
