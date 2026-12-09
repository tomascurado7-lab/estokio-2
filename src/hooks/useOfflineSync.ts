import { useState, useEffect, useCallback, useRef } from 'react';
import {
  performStockCountInFirestore,
  performStockTransferInFirestore,
  performWasteRegistrationInFirestore,
  performDeliveryConfirmationInFirestore
} from '../firebase/firestoreService';

export interface OfflineTransaction {
  id: string;
  type: 'stock_adjustment' | 'stock_count' | 'stock_transfer' | 'waste_registration' | 'delivery_confirmation';
  payload: any;
  timestamp: string;
  retryCount: number;
}

export function useOfflineSync(showToast?: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void) {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });

  const [queue, setQueue] = useState<OfflineTransaction[]>(() => {
    try {
      const saved = localStorage.getItem('estokio_offline_queue');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => {
    return localStorage.getItem('estokio_last_sync_time') || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  const isSyncingRef = useRef(false);

  // Sync to localStorage
  const saveQueue = useCallback((newQueue: OfflineTransaction[]) => {
    setQueue(newQueue);
    try {
      localStorage.setItem('estokio_offline_queue', JSON.stringify(newQueue));
    } catch (e) {}
  }, []);

  // Process queue against Firestore
  const processQueue = useCallback(async () => {
    if (isSyncingRef.current || !navigator.onLine) return;

    let currentQueue: OfflineTransaction[] = [];
    try {
      const saved = localStorage.getItem('estokio_offline_queue');
      currentQueue = saved ? JSON.parse(saved) : [];
    } catch (e) {
      currentQueue = [];
    }

    if (currentQueue.length === 0) return;

    isSyncingRef.current = true;
    setIsSyncing(true);

    const remainingQueue: OfflineTransaction[] = [];
    let syncedCount = 0;

    for (const tx of currentQueue) {
      try {
        if (tx.type === 'stock_adjustment' || tx.type === 'stock_count') {
          await performStockCountInFirestore(tx.payload.productId, tx.payload.newStock ?? tx.payload.newQuantity ?? 0, tx.payload.user || 'Chef Rafael');
          syncedCount++;
        } else if (tx.type === 'stock_transfer') {
          await performStockTransferInFirestore(tx.payload.productId, tx.payload.fromArea, tx.payload.toArea, tx.payload.quantity, tx.payload.user);
          syncedCount++;
        } else if (tx.type === 'waste_registration') {
          await performWasteRegistrationInFirestore(tx.payload.wasteRecord, tx.payload.user);
          syncedCount++;
        } else if (tx.type === 'delivery_confirmation') {
          await performDeliveryConfirmationInFirestore(tx.payload.deliveryId, tx.payload.user);
          syncedCount++;
        }
      } catch (err) {
        console.warn(`[OfflineSync] Erro ao sincronizar transação ${tx.id}:`, err);
        tx.retryCount += 1;
        remainingQueue.push(tx);
      }
    }

    saveQueue(remainingQueue);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLastSyncTime(nowTime);
    localStorage.setItem('estokio_last_sync_time', nowTime);

    isSyncingRef.current = false;
    setIsSyncing(false);

    if (syncedCount > 0 && showToast) {
      showToast(`Conexão restabelecida: ${syncedCount} transações sincronizadas com o Firestore!`, 'success');
    }
  }, [saveQueue, showToast]);

  // Enqueue a transaction
  const enqueueTransaction = useCallback(async (
    type: OfflineTransaction['type'],
    payload: any,
    directSyncFn?: () => Promise<any>
  ) => {
    // If online, try running direct Firestore write first
    if (navigator.onLine && directSyncFn) {
      try {
        await directSyncFn();
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setLastSyncTime(nowTime);
        localStorage.setItem('estokio_last_sync_time', nowTime);
        return;
      } catch (err) {
        console.warn('[OfflineSync] Falha na escrita direta, a enfileirar para sync posterior:', err);
      }
    }

    // Otherwise, enqueue in localStorage
    const newTx: OfflineTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      type,
      payload,
      timestamp: new Date().toISOString(),
      retryCount: 0
    };

    const updated = [...queue, newTx];
    saveQueue(updated);

    if (showToast) {
      showToast(`Modo Offline: transação de ${type.replace('_', ' ')} guardada na fila local.`, 'info');
    }
  }, [queue, saveQueue, showToast]);

  // Listen for online / offline events
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (showToast) {
        showToast('Ligação à internet restabelecida! A sincronizar dados...', 'info');
      }
      processQueue();
    };

    const handleOffline = () => {
      setIsOnline(false);
      if (showToast) {
        showToast('Sem ligação à rede. A trabalhar em modo offline.', 'warning');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check and auto-sync if queue has items
    if (navigator.onLine && queue.length > 0) {
      processQueue();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [processQueue, queue.length, showToast]);

  return {
    isOnline,
    queue,
    queueLength: queue.length,
    isSyncing,
    lastSyncTime,
    enqueueTransaction,
    syncNow: processQueue
  };
}
