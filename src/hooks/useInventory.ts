import { useState, useMemo } from 'react';
import { Product, StockStatus } from '../types';

export type InventoryArea = 'Cozinha' | 'Bar' | 'Armazém';

export type InventorySortField = 'name' | 'stock' | 'status' | 'expiry' | 'value';
export type SortDirection = 'asc' | 'desc';

export interface InventoryFilterOptions {
  status: 'todos' | StockStatus;
  category: string;
  supplier: string;
  expiryFilter: 'all' | '3_days' | '7_days';
}

export function calculateStockStatus(currentStock: number, minStock: number): StockStatus {
  if (currentStock < minStock) return 'critico';
  if (currentStock <= minStock * 1.2) return 'atencao';
  return 'normal';
}

export function useInventory(products: Product[], initialArea: InventoryArea = 'Cozinha') {
  const [selectedArea, setSelectedArea] = useState<InventoryArea>(initialArea);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<InventorySortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [filters, setFilters] = useState<InventoryFilterOptions>({
    status: 'todos',
    category: 'Todas',
    supplier: 'Todos',
    expiryFilter: 'all'
  });

  // Calculate active filter count (excluding defaults)
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.status !== 'todos') count++;
    if (filters.category !== 'Todas') count++;
    if (filters.supplier !== 'Todos') count++;
    if (filters.expiryFilter !== 'all') count++;
    return count;
  }, [filters]);

  const clearFilters = () => {
    setFilters({
      status: 'todos',
      category: 'Todas',
      supplier: 'Todos',
      expiryFilter: 'all'
    });
    setSearchTerm('');
  };

  // Products belonging to the selected area
  const areaProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.location === selectedArea) return true;
      const inDistribution = p.areaDistribution?.some(
        (a) => a.area === selectedArea && a.quantity > 0
      );
      return Boolean(inDistribution);
    });
  }, [products, selectedArea]);

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return areaProducts
      .filter((p) => {
        // Search filter
        if (term) {
          const matchName = p.name.toLowerCase().includes(term);
          const matchCat = p.category.toLowerCase().includes(term);
          const matchSku = p.sku.toLowerCase().includes(term);
          const matchSup = p.supplier.toLowerCase().includes(term);
          if (!matchName && !matchCat && !matchSku && !matchSup) return false;
        }

        // Status filter
        const currentEffectiveStatus = calculateStockStatus(p.currentStock, p.minStock);
        if (filters.status !== 'todos' && currentEffectiveStatus !== filters.status) {
          return false;
        }

        // Category filter
        if (filters.category !== 'Todas' && p.category !== filters.category) {
          return false;
        }

        // Supplier filter
        if (filters.supplier !== 'Todos' && p.supplier !== filters.supplier) {
          return false;
        }

        // Expiry filter
        if (filters.expiryFilter !== 'all') {
          // If product has lots, inspect them
          const hasNearExpiry = p.lots?.some(
            (l) => l.status === 'expira_breve' || l.expiry.includes('2 dias') || l.expiry.includes('3 dias') || l.expiry.includes('Amanhã')
          );
          if (!hasNearExpiry) return false;
        }

        return true;
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortField === 'name') {
          comparison = a.name.localeCompare(b.name, 'pt-MZ');
        } else if (sortField === 'stock') {
          comparison = a.currentStock - b.currentStock;
        } else if (sortField === 'status') {
          const priority = { critico: 0, atencao: 1, normal: 2 };
          const statusA = calculateStockStatus(a.currentStock, a.minStock);
          const statusB = calculateStockStatus(b.currentStock, b.minStock);
          comparison = priority[statusA] - priority[statusB];
        } else if (sortField === 'value') {
          const valA = a.currentStock * a.pricePerUnit;
          const valB = b.currentStock * b.pricePerUnit;
          comparison = valA - valB;
        } else if (sortField === 'expiry') {
          // If lots exist, compare status
          const aHasNear = a.lots?.some((l) => l.status === 'expira_breve') ? 0 : 1;
          const bHasNear = b.lots?.some((l) => l.status === 'expira_breve') ? 0 : 1;
          comparison = aHasNear - bHasNear;
        }

        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [areaProducts, searchTerm, filters, sortField, sortDirection]);

  // Critical products needing replenishment in current area
  const itemsNeedingRestock = useMemo(() => {
    return areaProducts.filter((p) => p.currentStock < p.minStock);
  }, [areaProducts]);

  return {
    selectedArea,
    setSelectedArea,
    searchTerm,
    setSearchTerm,
    sortField,
    setSortField,
    sortDirection,
    setSortDirection,
    filters,
    setFilters,
    activeFiltersCount,
    clearFilters,
    areaProducts,
    filteredProducts,
    itemsNeedingRestock
  };
}
