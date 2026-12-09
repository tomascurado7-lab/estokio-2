import { useState, useMemo, useEffect, useCallback } from 'react';
import { Delivery } from '../types';

export type ReceivingFilterTab = 'todas' | 'conferencia' | 'agendadas' | 'concluidas';

export interface ReceivingFilters {
  supplier: string;
  status: string;
  startDate: string;
  endDate: string;
  destinationLocation: string;
  discrepanciesOnly: boolean;
}

export type ReceivingSortField = 'guideNumber' | 'supplier' | 'itemsCount' | 'totalAmount' | 'date' | 'status';
export type SortDirection = 'asc' | 'desc';

export function useReceivingTable(
  deliveries: Delivery[],
  selectedDelivery: Delivery | null,
  onSelectDelivery: (delivery: Delivery) => void
) {
  const [activeTab, setActiveTab] = useState<ReceivingFilterTab>('conferencia');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<ReceivingSortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Advanced filters
  const [filters, setFilters] = useState<ReceivingFilters>({
    supplier: 'Todos',
    status: 'todos',
    startDate: '',
    endDate: '',
    destinationLocation: 'Todas',
    discrepanciesOnly: false
  });

  // Column visibility
  const [visibleColumns, setVisibleColumns] = useState({
    guideNumber: true,
    supplier: true,
    items: true,
    totalAmount: true,
    date: true,
    status: true
  });

  // Pagination (4 items per page by default)
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 4;

  // Keyboard navigation index
  const [keyboardIndex, setKeyboardIndex] = useState(-1);

  // Tab counters
  const tabCounts = useMemo(() => {
    const conferencia = deliveries.filter((d) => d.status === 'em_conferencia').length;
    const agendadas = deliveries.filter((d) => d.status === 'agendada').length;
    const concluidas = deliveries.filter((d) => d.status === 'concluida' || d.status === 'com_discrepancia').length;
    return {
      todas: deliveries.length,
      conferencia,
      agendadas,
      concluidas
    };
  }, [deliveries]);

  // Suppliers list for dropdowns
  const availableSuppliers = useMemo(() => {
    const set = new Set<string>();
    deliveries.forEach((d) => set.add(d.supplier));
    return ['Todos', ...Array.from(set).sort()];
  }, [deliveries]);

  // Filtered deliveries
  const filteredDeliveries = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return deliveries.filter((d) => {
      // 1. Tab filter
      if (activeTab === 'conferencia' && d.status !== 'em_conferencia') return false;
      if (activeTab === 'agendadas' && d.status !== 'agendada') return false;
      if (activeTab === 'concluidas' && d.status !== 'concluida' && d.status !== 'com_discrepancia') return false;

      // 2. Search term (guideNumber, supplier, invoice, product item names)
      if (term) {
        const matchGuide = d.guideNumber.toLowerCase().includes(term);
        const matchSup = d.supplier.toLowerCase().includes(term);
        const matchCat = d.category ? d.category.toLowerCase().includes(term) : false;
        const matchDriver = d.driver ? d.driver.toLowerCase().includes(term) : false;
        const matchItem = d.items?.some((it) => it.name.toLowerCase().includes(term));
        if (!matchGuide && !matchSup && !matchCat && !matchDriver && !matchItem) {
          return false;
        }
      }

      // 3. Advanced filters
      if (filters.supplier !== 'Todos' && d.supplier !== filters.supplier) {
        return false;
      }
      if (filters.status !== 'todos' && d.status !== filters.status) {
        return false;
      }
      if (filters.discrepanciesOnly && d.status !== 'com_discrepancia') {
        return false;
      }

      return true;
    });
  }, [deliveries, activeTab, searchTerm, filters]);

  // Sorted deliveries
  const sortedDeliveries = useMemo(() => {
    return [...filteredDeliveries].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'guideNumber':
          comparison = a.guideNumber.localeCompare(b.guideNumber);
          break;
        case 'supplier':
          comparison = a.supplier.localeCompare(b.supplier);
          break;
        case 'itemsCount':
          comparison = a.itemsCount - b.itemsCount;
          break;
        case 'totalAmount':
          comparison = a.totalAmount - b.totalAmount;
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
        case 'date':
        default:
          comparison = a.date.localeCompare(b.date);
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [filteredDeliveries, sortField, sortDirection]);

  // Pagination
  const totalItems = sortedDeliveries.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const paginatedDeliveries = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedDeliveries.slice(start, start + pageSize);
  }, [sortedDeliveries, currentPage, pageSize]);

  const handleSort = (field: ReceivingSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const clearFilters = () => {
    setFilters({
      supplier: 'Todos',
      status: 'todos',
      startDate: '',
      endDate: '',
      destinationLocation: 'Todas',
      discrepanciesOnly: false
    });
    setSearchTerm('');
    setCurrentPage(1);
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.supplier !== 'Todos') count++;
    if (filters.status !== 'todos') count++;
    if (filters.discrepanciesOnly) count++;
    return count;
  }, [filters]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setKeyboardIndex((prev) => {
          const next = prev < paginatedDeliveries.length - 1 ? prev + 1 : 0;
          if (paginatedDeliveries[next]) {
            onSelectDelivery(paginatedDeliveries[next]);
          }
          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setKeyboardIndex((prev) => {
          const next = prev > 0 ? prev - 1 : paginatedDeliveries.length - 1;
          if (paginatedDeliveries[next]) {
            onSelectDelivery(paginatedDeliveries[next]);
          }
          return next;
        });
      } else if (e.key === 'Enter') {
        if (keyboardIndex >= 0 && paginatedDeliveries[keyboardIndex]) {
          onSelectDelivery(paginatedDeliveries[keyboardIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paginatedDeliveries, keyboardIndex, onSelectDelivery]);

  return {
    activeTab,
    setActiveTab,
    tabCounts,
    searchTerm,
    setSearchTerm,
    filters,
    setFilters,
    clearFilters,
    activeFiltersCount,
    availableSuppliers,
    sortField,
    sortDirection,
    handleSort,
    visibleColumns,
    setVisibleColumns,
    totalItems,
    totalPages,
    currentPage,
    setCurrentPage,
    pageSize,
    paginatedDeliveries,
    sortedDeliveries,
    keyboardIndex
  };
}
