import { useState, useMemo, useEffect, useCallback } from 'react';
import { Product, StockStatus, ProductLot } from '../types';

export type InventoryArea = 'Cozinha' | 'Bar' | 'Armazém';
export type InventorySortColumn = 'name' | 'stock' | 'minStock' | 'expiry' | 'status';
export type SortOrder = 'asc' | 'desc';

export interface ExpiryInfo {
  label: string;
  isUrgent: boolean; // <= 3 days or expired
  isExpired: boolean;
  daysRemaining: number;
}

/**
 * Calculates stock in a specific area from distribution or fallback location
 */
export function getAreaStock(product: Product, area: InventoryArea): number {
  if (product.areaDistribution && product.areaDistribution.length > 0) {
    const item = product.areaDistribution.find((a) => a.area === area);
    if (item !== undefined) {
      return item.quantity;
    }
  }
  return product.location === area ? product.currentStock : 0;
}

/**
 * Parses product expiry date or lot expiry to determine days remaining and relative label
 */
export function getProductExpiryInfo(product: Product): ExpiryInfo {
  // If product has lots, check earliest lot expiry
  if (product.lots && product.lots.length > 0) {
    const urgentLot = product.lots.find(
      (l) => l.status === 'expira_breve' || l.status === 'expirado' || l.expiry.includes('Amanhã') || l.expiry.includes('2 dias')
    );
    if (urgentLot) {
      const isExp = urgentLot.status === 'expirado';
      return {
        label: urgentLot.expiry,
        isUrgent: true,
        isExpired: isExp,
        daysRemaining: isExp ? -1 : 2
      };
    }
  }

  if (!product.expiryDate) {
    return {
      label: 'Sem validade',
      isUrgent: false,
      isExpired: false,
      daysRemaining: 999
    };
  }

  const parts = product.expiryDate.split(/[/.-]/);
  let expDate: Date;
  if (parts.length === 3) {
    // Check if DD/MM/YYYY or YYYY-MM-DD
    if (parts[0].length === 4) {
      expDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    } else {
      expDate = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
    }
  } else {
    expDate = new Date(product.expiryDate);
  }

  if (isNaN(expDate.getTime())) {
    return {
      label: product.expiryDate,
      isUrgent: false,
      isExpired: false,
      daysRemaining: 30
    };
  }

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  expDate.setHours(0, 0, 0, 0);

  const diffMs = expDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: 'Expirado', isUrgent: true, isExpired: true, daysRemaining: diffDays };
  }
  if (diffDays === 0) {
    return { label: 'Hoje', isUrgent: true, isExpired: false, daysRemaining: 0 };
  }
  if (diffDays === 1) {
    return { label: 'Amanhã', isUrgent: true, isExpired: false, daysRemaining: 1 };
  }
  if (diffDays <= 3) {
    return { label: `em ${diffDays} dias`, isUrgent: true, isExpired: false, daysRemaining: diffDays };
  }
  if (diffDays <= 7) {
    return { label: `em ${diffDays} dias`, isUrgent: false, isExpired: false, daysRemaining: diffDays };
  }

  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return {
    label: `${expDate.getDate()} ${months[expDate.getMonth()]}`,
    isUrgent: false,
    isExpired: false,
    daysRemaining: diffDays
  };
}

/**
 * Calculates stock status following the prompt rules:
 * - Crítico: stock < mínimo
 * - Atenção: stock entre mínimo e mínimo + 20%, OU validade <= 3 dias
 * - Normal: restante
 */
export function calculateEffectiveStatus(
  stock: number,
  minStock: number,
  product: Product
): StockStatus {
  if (stock < minStock) {
    return 'critico';
  }
  const expiryInfo = getProductExpiryInfo(product);
  if (stock <= minStock * 1.2 || expiryInfo.isUrgent) {
    return 'atencao';
  }
  return 'normal';
}

export interface InventoryFilterState {
  status: 'todos' | StockStatus;
  category: string;
  supplier: string;
  expiryFilter: 'todos' | '3_dias' | '7_dias' | '30_dias' | 'expirados';
  minQuantity: string;
  maxQuantity: string;
}

export function useInventoryTable(
  products: Product[],
  initialArea: InventoryArea = 'Cozinha',
  selectedProduct: Product | null,
  onSelectProduct: (p: Product) => void
) {
  const [selectedArea, setSelectedArea] = useState<InventoryArea>(initialArea);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortColumn, setSortColumn] = useState<InventorySortColumn>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  // Filters
  const [filters, setFilters] = useState<InventoryFilterState>({
    status: 'todos',
    category: 'Todas',
    supplier: 'Todos',
    expiryFilter: 'todos',
    minQuantity: '',
    maxQuantity: ''
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(12);

  // Multi-selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Keyboard navigation index
  const [keyboardIndex, setKeyboardIndex] = useState<number>(-1);

  // Categories and Suppliers for filter dropdowns
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.category));
    return ['Todas', ...Array.from(set).sort()];
  }, [products]);

  const availableSuppliers = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.supplier) set.add(p.supplier);
    });
    return ['Todos', ...Array.from(set).sort()];
  }, [products]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.status !== 'todos') count++;
    if (filters.category !== 'Todas') count++;
    if (filters.supplier !== 'Todos') count++;
    if (filters.expiryFilter !== 'todos') count++;
    if (filters.minQuantity !== '') count++;
    if (filters.maxQuantity !== '') count++;
    return count;
  }, [filters]);

  const clearFilters = useCallback(() => {
    setFilters({
      status: 'todos',
      category: 'Todas',
      supplier: 'Todos',
      expiryFilter: 'todos',
      minQuantity: '',
      maxQuantity: ''
    });
    setSearchTerm('');
    setCurrentPage(1);
  }, []);

  // Filter products by area, search, and criteria
  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const minQty = filters.minQuantity !== '' ? parseFloat(filters.minQuantity) : null;
    const maxQty = filters.maxQuantity !== '' ? parseFloat(filters.maxQuantity) : null;

    return products.filter((p) => {
      // 1. Area presence: product must exist in the selected area
      const areaStock = getAreaStock(p, selectedArea);
      const isConfiguredForArea =
        p.location === selectedArea ||
        (p.areaDistribution && p.areaDistribution.some((a) => a.area === selectedArea && a.quantity > 0));

      if (!isConfiguredForArea && areaStock <= 0) {
        return false;
      }

      // 2. Search term (name, category, SKU, supplier, barcode)
      if (term) {
        const matchName = p.name.toLowerCase().includes(term);
        const matchCat = p.category.toLowerCase().includes(term);
        const matchSku = p.sku.toLowerCase().includes(term);
        const matchSup = p.supplier ? p.supplier.toLowerCase().includes(term) : false;
        if (!matchName && !matchCat && !matchSku && !matchSup) {
          return false;
        }
      }

      // 3. Status filter
      const effectiveStatus = calculateEffectiveStatus(areaStock, p.minStock, p);
      if (filters.status !== 'todos' && effectiveStatus !== filters.status) {
        return false;
      }

      // 4. Category filter
      if (filters.category !== 'Todas' && p.category !== filters.category) {
        return false;
      }

      // 5. Supplier filter
      if (filters.supplier !== 'Todos' && p.supplier !== filters.supplier) {
        return false;
      }

      // 6. Expiry filter
      if (filters.expiryFilter !== 'todos') {
        const expInfo = getProductExpiryInfo(p);
        if (filters.expiryFilter === '3_dias' && (!expInfo.isUrgent || expInfo.daysRemaining > 3)) {
          return false;
        }
        if (filters.expiryFilter === '7_dias' && expInfo.daysRemaining > 7) {
          return false;
        }
        if (filters.expiryFilter === '30_dias' && expInfo.daysRemaining > 30) {
          return false;
        }
        if (filters.expiryFilter === 'expirados' && !expInfo.isExpired) {
          return false;
        }
      }

      // 7. Quantity range
      if (minQty !== null && !isNaN(minQty) && areaStock < minQty) {
        return false;
      }
      if (maxQty !== null && !isNaN(maxQty) && areaStock > maxQty) {
        return false;
      }

      return true;
    });
  }, [products, selectedArea, searchTerm, filters]);

  // Sort products
  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      let comparison = 0;
      const stockA = getAreaStock(a, selectedArea);
      const stockB = getAreaStock(b, selectedArea);

      switch (sortColumn) {
        case 'name':
          comparison = a.name.localeCompare(b.name, 'pt-MZ');
          break;
        case 'stock':
          comparison = stockA - stockB;
          break;
        case 'minStock':
          comparison = a.minStock - b.minStock;
          break;
        case 'status': {
          const priority = { critico: 0, atencao: 1, normal: 2 };
          const statusA = calculateEffectiveStatus(stockA, a.minStock, a);
          const statusB = calculateEffectiveStatus(stockB, b.minStock, b);
          comparison = priority[statusA] - priority[statusB];
          break;
        }
        case 'expiry': {
          const expA = getProductExpiryInfo(a).daysRemaining;
          const expB = getProductExpiryInfo(b).daysRemaining;
          comparison = expA - expB;
          break;
        }
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [filteredProducts, sortColumn, sortOrder, selectedArea]);

  // Total pages and pagination
  const totalItems = sortedProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  // Reset current page when filters or total items shrink
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedProducts.slice(start, start + pageSize);
  }, [sortedProducts, currentPage, pageSize]);

  // Sort handler
  const handleSort = (column: InventorySortColumn) => {
    if (sortColumn === column) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortOrder('asc');
    }
  };

  // Toggle single item selection
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Toggle all visible items on current page
  const toggleSelectAll = () => {
    const visibleIds = paginatedProducts.map((p) => p.id);
    const allSelected = visibleIds.every((id) => selectedIds.has(id));

    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const isAllPageSelected =
    paginatedProducts.length > 0 && paginatedProducts.every((p) => selectedIds.has(p.id));

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setKeyboardIndex((prev) => {
          const next = prev < paginatedProducts.length - 1 ? prev + 1 : 0;
          if (paginatedProducts[next]) {
            onSelectProduct(paginatedProducts[next]);
          }
          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setKeyboardIndex((prev) => {
          const next = prev > 0 ? prev - 1 : paginatedProducts.length - 1;
          if (paginatedProducts[next]) {
            onSelectProduct(paginatedProducts[next]);
          }
          return next;
        });
      } else if (e.key === 'Enter') {
        if (keyboardIndex >= 0 && paginatedProducts[keyboardIndex]) {
          onSelectProduct(paginatedProducts[keyboardIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paginatedProducts, keyboardIndex, onSelectProduct]);

  return {
    selectedArea,
    setSelectedArea,
    searchTerm,
    setSearchTerm,
    sortColumn,
    sortOrder,
    handleSort,
    filters,
    setFilters,
    activeFiltersCount,
    clearFilters,
    availableCategories,
    availableSuppliers,
    totalItems,
    totalPages,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    paginatedProducts,
    sortedProducts,
    selectedIds,
    toggleSelect,
    toggleSelectAll,
    isAllPageSelected,
    clearSelection,
    keyboardIndex,
    setKeyboardIndex
  };
}
