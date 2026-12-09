import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
  runTransaction,
  query,
  where,
  Query
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './config';
import { Product, Task, Delivery, WasteRecord, ProductMovement } from '../types';
import { INITIAL_PRODUCTS, INITIAL_TASKS, INITIAL_DELIVERIES, INITIAL_WASTE } from '../data/mockData';

export const DEFAULT_RESTAURANT_ID = 'rest-central';
const BOOTSTRAP_ADMIN_EMAIL = 'tomascurado7@gmail.com';

export interface Restaurant {
  id: string;
  name: string;
  code?: string;
  address?: string;
  ownerId: string;
  plan?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RestaurantMember {
  id: string;
  restaurantId: string;
  userId: string;
  role: 'owner' | 'chef' | 'manager' | 'staff';
  email?: string;
  joinedAt?: string;
}

export interface StockLedgerEntry {
  id: string;
  restaurantId?: string;
  ownerId?: string;
  productId: string;
  productName: string;
  type: 'consumo' | 'rececao' | 'desperdicio' | 'transferencia' | 'ajuste';
  title: string;
  amount: number;
  unit: string;
  location: string;
  destinationLocation?: string;
  timestamp: string;
  user: string;
  reason?: string;
}

function getAuthenticatedUid(): string | null {
  return auth.currentUser?.uid || null;
}

function isBootstrapAdminSession(): boolean {
  return (
    auth.currentUser?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL &&
    auth.currentUser?.emailVerified === true
  );
}

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const cleaned: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      cleaned[k] = v;
    }
  }
  return cleaned as T;
}

function buildOwnerScopedQuery(collectionName: string, ownerUid?: string): Query {
  const colRef = collection(db, collectionName);
  if (isBootstrapAdminSession()) {
    return colRef;
  }
  const uid = ownerUid || getAuthenticatedUid();
  return uid ? query(colRef, where('ownerId', '==', uid)) : colRef;
}

// Ensure Tenant setup exists for current restaurant
export async function ensureRestaurantSetup(
  restaurantId: string = DEFAULT_RESTAURANT_ID,
  user?: { uid: string; email?: string | null; displayName?: string | null }
) {
  if (!auth.currentUser) return;
  try {
    const userUid = user?.uid || auth.currentUser.uid;
    const userEmail = user?.email || auth.currentUser.email || BOOTSTRAP_ADMIN_EMAIL;
    const userDisplayName = user?.displayName || auth.currentUser.displayName || 'Chef Rafael';

    const restDocRef = doc(db, 'restaurants', restaurantId);
    const existingRest = await getDoc(restDocRef).catch(() => null);
    if (!existingRest || !existingRest.exists()) {
      await setDoc(restDocRef, {
        id: restaurantId,
        name: 'Restaurante Central',
        code: 'EST-MAPUTO-01',
        address: 'Av. Julius Nyerere, Polana, Maputo',
        ownerId: userUid,
        plan: 'Plano Pro Maputo',
        updatedAt: new Date().toISOString()
      });
    }

    const memberDocRef = doc(db, 'restaurants', restaurantId, 'members', userUid);
    await setDoc(
      memberDocRef,
      {
        id: userUid,
        restaurantId,
        userId: userUid,
        role: 'owner',
        email: userEmail,
        joinedAt: new Date().toISOString()
      },
      { merge: true }
    );

    const userDocRef = doc(db, 'users', userUid);
    await setDoc(
      userDocRef,
      {
        id: userUid,
        email: userEmail,
        displayName: userDisplayName,
        restaurantId,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Tenant setup notice (handled):', err);
  }
}

// Subscribe to Products with Auto-Seeding & Owner/Restaurant Isolation
export function subscribeProducts(
  onUpdate: (products: Product[]) => void,
  onError?: (err: any) => void,
  restaurantId: string = DEFAULT_RESTAURANT_ID,
  ownerUid?: string
) {
  const uid = ownerUid || getAuthenticatedUid();
  if (!uid) return () => {};
  const q = buildOwnerScopedQuery('products', uid);

  return onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        try {
          for (const prod of INITIAL_PRODUCTS) {
            await setDoc(
              doc(db, 'products', prod.id),
              stripUndefined({
                ...prod,
                restaurantId,
                ownerId: uid
              })
            );
          }
        } catch (e) {
          console.warn('Seeding products failed:', e);
        }
      } else {
        const prods: Product[] = [];
        snapshot.forEach((d) => {
          const item = d.data() as Product;
          if (!item.restaurantId || item.restaurantId === restaurantId) {
            prods.push({ ...item, restaurantId });
          }
        });
        onUpdate(prods);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
      if (onError) onError(error);
    }
  );
}

// Subscribe to Tasks with Auto-Seeding & Owner/Restaurant Isolation
export function subscribeTasks(
  onUpdate: (tasks: Task[]) => void,
  onError?: (err: any) => void,
  restaurantId: string = DEFAULT_RESTAURANT_ID,
  ownerUid?: string
) {
  const uid = ownerUid || getAuthenticatedUid();
  if (!uid) return () => {};
  const q = buildOwnerScopedQuery('tasks', uid);

  return onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        try {
          for (const t of INITIAL_TASKS) {
            await setDoc(
              doc(db, 'tasks', t.id),
              stripUndefined({
                ...t,
                restaurantId,
                ownerId: uid
              })
            );
          }
        } catch (e) {
          console.warn('Seeding tasks failed:', e);
        }
      } else {
        const list: Task[] = [];
        snapshot.forEach((d) => {
          const item = d.data() as Task;
          if (!item.restaurantId || item.restaurantId === restaurantId) {
            list.push({ ...item, restaurantId });
          }
        });
        onUpdate(list);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
      if (onError) onError(error);
    }
  );
}

// Subscribe to Deliveries with Auto-Seeding & Owner/Restaurant Isolation
export function subscribeDeliveries(
  onUpdate: (deliveries: Delivery[]) => void,
  onError?: (err: any) => void,
  restaurantId: string = DEFAULT_RESTAURANT_ID,
  ownerUid?: string
) {
  const uid = ownerUid || getAuthenticatedUid();
  if (!uid) return () => {};
  const q = buildOwnerScopedQuery('deliveries', uid);

  return onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        try {
          for (const del of INITIAL_DELIVERIES) {
            await setDoc(
              doc(db, 'deliveries', del.id),
              stripUndefined({
                ...del,
                restaurantId,
                ownerId: uid
              })
            );
          }
        } catch (e) {
          console.warn('Seeding deliveries failed:', e);
        }
      } else {
        const list: Delivery[] = [];
        snapshot.forEach((d) => {
          const item = d.data() as Delivery;
          if (!item.restaurantId || item.restaurantId === restaurantId) {
            list.push({ ...item, restaurantId });
          }
        });
        onUpdate(list);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'deliveries');
      if (onError) onError(error);
    }
  );
}

// Subscribe to Waste with Auto-Seeding & Owner/Restaurant Isolation
export function subscribeWaste(
  onUpdate: (waste: WasteRecord[]) => void,
  onError?: (err: any) => void,
  restaurantId: string = DEFAULT_RESTAURANT_ID,
  ownerUid?: string
) {
  const uid = ownerUid || getAuthenticatedUid();
  if (!uid) return () => {};
  const q = buildOwnerScopedQuery('waste', uid);

  return onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        try {
          for (const w of INITIAL_WASTE) {
            await setDoc(
              doc(db, 'waste', w.id),
              stripUndefined({
                ...w,
                restaurantId,
                ownerId: uid
              })
            );
          }
        } catch (e) {
          console.warn('Seeding waste failed:', e);
        }
      } else {
        const list: WasteRecord[] = [];
        snapshot.forEach((d) => {
          const item = d.data() as WasteRecord;
          if (!item.restaurantId || item.restaurantId === restaurantId) {
            list.push({ ...item, restaurantId });
          }
        });
        onUpdate(list);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'waste');
      if (onError) onError(error);
    }
  );
}

// Subscribe to Movements Ledger & Owner/Restaurant Isolation
export function subscribeMovements(
  onUpdate: (movements: StockLedgerEntry[]) => void,
  onError?: (err: any) => void,
  restaurantId: string = DEFAULT_RESTAURANT_ID,
  ownerUid?: string
) {
  const uid = ownerUid || getAuthenticatedUid();
  if (!uid) return () => {};
  const q = buildOwnerScopedQuery('movements', uid);

  return onSnapshot(
    q,
    (snapshot) => {
      const list: StockLedgerEntry[] = [];
      snapshot.forEach((d) => {
        const item = d.data() as StockLedgerEntry;
        if (!item.restaurantId || item.restaurantId === restaurantId) {
          list.push({ ...item, restaurantId });
        }
      });
      list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'movements');
      if (onError) onError(error);
    }
  );
}

// Update Single Product
export async function saveProductToFirestore(product: Product) {
  const uid = getAuthenticatedUid();
  if (!uid) return;
  try {
    await setDoc(
      doc(db, 'products', product.id),
      stripUndefined({
        ...product,
        restaurantId: product.restaurantId || DEFAULT_RESTAURANT_ID,
        ownerId: product.ownerId || uid,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${product.id}`);
  }
}

// Update Single Task
export async function saveTaskToFirestore(task: Task) {
  const uid = getAuthenticatedUid();
  if (!uid) return;
  try {
    await setDoc(
      doc(db, 'tasks', task.id),
      stripUndefined({
        ...task,
        restaurantId: task.restaurantId || DEFAULT_RESTAURANT_ID,
        ownerId: (task as any).ownerId || uid,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tasks/${task.id}`);
  }
}

// Update Single Delivery
export async function saveDeliveryToFirestore(delivery: Delivery) {
  const uid = getAuthenticatedUid();
  if (!uid) return;
  try {
    await setDoc(
      doc(db, 'deliveries', delivery.id),
      stripUndefined({
        ...delivery,
        restaurantId: delivery.restaurantId || DEFAULT_RESTAURANT_ID,
        ownerId: (delivery as any).ownerId || uid,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `deliveries/${delivery.id}`);
  }
}

// Per-product serialization queue to prevent transaction base-version collisions on rapid concurrent updates
const productWriteQueues = new Map<string, Promise<any>>();

export function queueProductWrite<T>(productId: string, action: () => Promise<T>): Promise<T> {
  const previous = productWriteQueues.get(productId) || Promise.resolve();
  const next = previous
    .then(() => action())
    .catch((err) => {
      console.warn(`Write queue for ${productId} warning:`, err);
    });
  productWriteQueues.set(productId, next);
  return next as Promise<T>;
}

// Record Stock Count Audit (Creates adjustment movement + updates stock)
export async function performStockCountInFirestore(
  productId: string,
  newQuantity: number,
  user: string = 'Chef Rafael'
) {
  const uid = getAuthenticatedUid();
  if (!uid) return;

  return queueProductWrite(productId, async () => {
    const maxRetries = 3;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        await runTransaction(db, async (tx) => {
          const prodRef = doc(db, 'products', productId);
          const prodSnap = await tx.get(prodRef);

          if (!prodSnap.exists()) {
            const fallbackProd = INITIAL_PRODUCTS.find((p) => p.id === productId);
            if (fallbackProd) {
              tx.set(
                prodRef,
                stripUndefined({
                  ...fallbackProd,
                  restaurantId: DEFAULT_RESTAURANT_ID,
                  ownerId: uid,
                  currentStock: newQuantity,
                  updatedAt: new Date().toISOString()
                })
              );
            }
            return;
          }

          const product = prodSnap.data() as Product;
          const diff = Number((newQuantity - product.currentStock).toFixed(1));

          const newStatus =
            newQuantity <= product.minStock * 0.6
              ? 'critico'
              : newQuantity <= product.minStock
              ? 'atencao'
              : 'normal';

          const movementId = `mov-${Date.now()}`;
          const timeStr = 'Hoje, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

          const newMovement: ProductMovement = {
            id: movementId,
            type: 'consumo',
            title: `Contagem física de stock (${diff >= 0 ? '+' : ''}${diff} ${product.unit})`,
            time: timeStr,
            amount: diff,
            unit: product.unit,
            location: product.location
          };

          const ledgerEntry: StockLedgerEntry = {
            id: movementId,
            restaurantId: product.restaurantId || DEFAULT_RESTAURANT_ID,
            ownerId: product.ownerId || uid,
            productId,
            productName: product.name,
            type: 'ajuste',
            title: `Ajuste de inventário físico`,
            amount: diff,
            unit: product.unit,
            location: product.location,
            timestamp: new Date().toISOString(),
            user,
            reason: 'Auditoria de stock regular'
          };

          tx.update(prodRef, {
            currentStock: newQuantity,
            status: newStatus,
            movements: [newMovement, ...(product.movements || [])].slice(0, 500),
            updatedAt: new Date().toISOString()
          });

          const movementDocRef = doc(db, 'movements', movementId);
          tx.set(movementDocRef, stripUndefined(ledgerEntry));
        });
        return; // Success
      } catch (error: any) {
        const errorMsg = error?.message || String(error);
        const isConflict =
          errorMsg.includes('does not match the required base version') ||
          errorMsg.includes('version') ||
          errorMsg.includes('aborted') ||
          errorMsg.includes('failed-precondition');

        if (isConflict && attempt < maxRetries - 1) {
          await new Promise((r) => setTimeout(r, 70 * (attempt + 1) + Math.random() * 40));
          continue;
        }

        if (isConflict) {
          try {
            const prodRef = doc(db, 'products', productId);
            await setDoc(
              prodRef,
              { currentStock: newQuantity, updatedAt: new Date().toISOString() },
              { merge: true }
            );
            return;
          } catch (mergeErr) {
            console.warn('Fallback setDoc merge failed:', mergeErr);
          }
        }

        handleFirestoreError(error, OperationType.WRITE, `products/${productId}`);
        break;
      }
    }
  });
}

// Perform Internal Stock Transfer (Warehouse <-> Kitchen <-> Bar)
export async function performStockTransferInFirestore(
  productId: string,
  fromArea: 'Cozinha' | 'Bar' | 'Armazém',
  toArea: 'Cozinha' | 'Bar' | 'Armazém',
  quantity: number,
  user: string = 'Chef Rafael'
) {
  const uid = getAuthenticatedUid();
  if (!uid || fromArea === toArea || quantity <= 0) return;

  return queueProductWrite(productId, async () => {
    try {
      await runTransaction(db, async (tx) => {
        const prodRef = doc(db, 'products', productId);
        const prodSnap = await tx.get(prodRef);

        if (!prodSnap.exists()) return;
        const product = prodSnap.data() as Product;

        const currentDist = product.areaDistribution || [
          { area: 'Cozinha', quantity: product.currentStock },
          { area: 'Bar', quantity: 0 },
          { area: 'Armazém', quantity: 0 }
        ];

        const fromEntry = currentDist.find((a) => a.area === fromArea);
        if (!fromEntry || fromEntry.quantity < quantity) {
          throw new Error(
            `Quantidade insuficiente em ${fromArea}. Disponível: ${fromEntry?.quantity || 0} ${product.unit}`
          );
        }

        const updatedDist = currentDist.map((a) => {
          if (a.area === fromArea) return { ...a, quantity: Number((a.quantity - quantity).toFixed(1)) };
          if (a.area === toArea) return { ...a, quantity: Number((a.quantity + quantity).toFixed(1)) };
          return a;
        });

        const movementId = `mov-${Date.now()}`;
        const timeStr = 'Hoje, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const newMovement: ProductMovement = {
          id: movementId,
          type: 'transferencia',
          title: `Transferência: ${fromArea} → ${toArea}`,
          time: timeStr,
          amount: quantity,
          unit: product.unit,
          location: toArea
        };

        const ledgerEntry: StockLedgerEntry = {
          id: movementId,
          restaurantId: product.restaurantId || DEFAULT_RESTAURANT_ID,
          ownerId: product.ownerId || uid,
          productId,
          productName: product.name,
          type: 'transferencia',
          title: `Transferência interna de stock`,
          amount: quantity,
          unit: product.unit,
          location: fromArea,
          destinationLocation: toArea,
          timestamp: new Date().toISOString(),
          user,
          reason: 'Reabastecimento operacional de turno'
        };

        tx.update(prodRef, {
          areaDistribution: updatedDist,
          movements: [newMovement, ...(product.movements || [])].slice(0, 500),
          updatedAt: new Date().toISOString()
        });

        const movementDocRef = doc(db, 'movements', movementId);
        tx.set(movementDocRef, stripUndefined(ledgerEntry));
      });
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      if (!errorMsg.includes('does not match the required base version')) {
        handleFirestoreError(error, OperationType.WRITE, `products/${productId}`);
      }
    }
  });
}

// Record Waste with Stock Deduction & Movement Ledger
export async function performWasteRegistrationInFirestore(
  wasteRecord: WasteRecord,
  user: string = 'Chef Rafael'
) {
  const uid = getAuthenticatedUid();
  if (!uid) return;

  return queueProductWrite(wasteRecord.productId, async () => {
    try {
      await runTransaction(db, async (tx) => {
        const prodRef = doc(db, 'products', wasteRecord.productId);
        const prodSnap = await tx.get(prodRef);

        const wasteWithTenant = stripUndefined({
          ...wasteRecord,
          restaurantId: wasteRecord.restaurantId || DEFAULT_RESTAURANT_ID,
          ownerId: uid
        });

        const wasteDocRef = doc(db, 'waste', wasteRecord.id);
        tx.set(wasteDocRef, wasteWithTenant);

        const movementId = `mov-${Date.now()}`;
        const ledgerEntry: StockLedgerEntry = {
          id: movementId,
          restaurantId: wasteWithTenant.restaurantId,
          ownerId: uid,
          productId: wasteRecord.productId,
          productName: wasteRecord.productName,
          type: 'desperdicio',
          title: `Registo de quebra (${wasteRecord.reason})`,
          amount: -wasteRecord.quantity,
          unit: wasteRecord.unit,
          location: wasteRecord.location,
          timestamp: new Date().toISOString(),
          user,
          reason: wasteRecord.reason
        };

        const movementDocRef = doc(db, 'movements', movementId);
        tx.set(movementDocRef, stripUndefined(ledgerEntry));

        if (prodSnap.exists()) {
          const prod = prodSnap.data() as Product;
          const newStock = Math.max(0, Number((prod.currentStock - wasteRecord.quantity).toFixed(1)));
          const newStatus =
            newStock <= prod.minStock * 0.6 ? 'critico' : newStock <= prod.minStock ? 'atencao' : 'normal';

          const updatedDist = (prod.areaDistribution || []).map((a) => {
            if (a.area === 'Cozinha') return { ...a, quantity: Math.max(0, Number((a.quantity - wasteRecord.quantity).toFixed(1))) };
            return a;
          });

          const newMovement: ProductMovement = {
            id: movementId,
            type: 'desperdicio',
            title: `Quebra / Desperdício (${wasteRecord.reason})`,
            time: 'Hoje, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            amount: -wasteRecord.quantity,
            unit: wasteRecord.unit,
            location: wasteRecord.location
          };

          tx.update(prodRef, {
            currentStock: newStock,
            status: newStatus,
            areaDistribution: updatedDist,
            movements: [newMovement, ...(prod.movements || [])].slice(0, 500),
            updatedAt: new Date().toISOString()
          });
        }
      });
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      if (!errorMsg.includes('does not match the required base version')) {
        handleFirestoreError(error, OperationType.WRITE, `waste/${wasteRecord.id}`);
      }
    }
  });
}

// Confirm Delivery Inbound (Increases product stock and writes ledger)
export async function performDeliveryConfirmationInFirestore(
  deliveryId: string,
  user: string = 'Chef Rafael'
) {
  const uid = getAuthenticatedUid();
  if (!uid) return;

  try {
    const prodsSnap = await getDocs(buildOwnerScopedQuery('products', uid));
    const allProds: Product[] = [];
    prodsSnap.forEach((d) => allProds.push(d.data() as Product));

    await runTransaction(db, async (tx) => {
      const delRef = doc(db, 'deliveries', deliveryId);
      const delSnap = await tx.get(delRef);

      if (!delSnap.exists()) return;
      const delivery = delSnap.data() as Delivery;

      tx.update(delRef, { status: 'concluida', updatedAt: new Date().toISOString() });

      for (const item of delivery.items) {
        const prod = allProds.find(
          (p) =>
            p.name.toLowerCase().includes(item.name.toLowerCase()) ||
            item.name.toLowerCase().includes(p.name.toLowerCase())
        );
        if (prod) {
          const prodRef = doc(db, 'products', prod.id);
          const currentProdSnap = await tx.get(prodRef);
          if (currentProdSnap.exists()) {
            const currentData = currentProdSnap.data() as Product;
            const addedQty = item.received;
            const newStock = Number((currentData.currentStock + addedQty).toFixed(1));
            const newStatus =
              newStock <= currentData.minStock * 0.6 ? 'critico' : newStock <= currentData.minStock ? 'atencao' : 'normal';

            const movementId = `mov-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
            const ledgerEntry: StockLedgerEntry = {
              id: movementId,
              restaurantId: delivery.restaurantId || DEFAULT_RESTAURANT_ID,
              ownerId: currentData.ownerId || uid,
              productId: prod.id,
              productName: currentData.name,
              type: 'rececao',
              title: `Receção mercadoria (Guia ${delivery.guideNumber})`,
              amount: addedQty,
              unit: item.unit,
              location: 'Entrada / Armazém',
              timestamp: new Date().toISOString(),
              user,
              reason: `Fornecedor ${delivery.supplier}`
            };

            tx.update(prodRef, {
              currentStock: newStock,
              status: newStatus,
              movements: [
                {
                  id: movementId,
                  type: 'rececao',
                  title: `Receção mercadoria (Guia ${delivery.guideNumber})`,
                  time: 'Hoje, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  amount: addedQty,
                  unit: item.unit,
                  location: 'Entrada'
                },
                ...(currentData.movements || [])
              ].slice(0, 500),
              updatedAt: new Date().toISOString()
            });

            const movementDocRef = doc(db, 'movements', movementId);
            tx.set(movementDocRef, stripUndefined(ledgerEntry));
          }
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `deliveries/${deliveryId}`);
  }
}

// Admin Delete Helpers
export async function deleteProductFromFirestore(productId: string) {
  if (!getAuthenticatedUid()) return;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function deleteTaskFromFirestore(taskId: string) {
  if (!getAuthenticatedUid()) return;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
  }
}

export async function deleteDeliveryFromFirestore(deliveryId: string) {
  if (!getAuthenticatedUid()) return;
  try {
    await deleteDoc(doc(db, 'deliveries', deliveryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `deliveries/${deliveryId}`);
  }
}

export async function getRestaurantFromFirestore(
  restaurantId: string = DEFAULT_RESTAURANT_ID
): Promise<Restaurant | null> {
  if (!getAuthenticatedUid()) return null;
  try {
    const snap = await getDoc(doc(db, 'restaurants', restaurantId));
    if (snap.exists()) {
      return snap.data() as Restaurant;
    }
    return null;
  } catch (error) {
    console.warn('Could not read restaurant doc:', error);
    return null;
  }
}

export async function updateRestaurantInFirestore(
  updates: Partial<Restaurant>,
  restaurantId: string = DEFAULT_RESTAURANT_ID
): Promise<boolean> {
  const uid = getAuthenticatedUid();
  if (!uid) return false;
  try {
    await setDoc(
      doc(db, 'restaurants', restaurantId),
      stripUndefined({
        ...updates,
        id: restaurantId,
        ownerId: updates.ownerId || uid,
        updatedAt: new Date().toISOString()
      }),
      { merge: true }
    );
    return true;
  } catch (error) {
    console.warn('Restaurant update Firestore notice:', error);
    return false;
  }
}

export interface FirestoreDiagnostics {
  connected: boolean;
  latencyMs: number;
  checkedAt: string;
  counts: {
    products: number;
    tasks: number;
    deliveries: number;
    waste: number;
    movements: number;
    restaurants: number;
  };
  error?: string;
}

export async function getFirestoreDiagnostics(): Promise<FirestoreDiagnostics> {
  const startedAt = Date.now();
  const uid = getAuthenticatedUid();
  if (!uid) {
    return {
      connected: false,
      latencyMs: Date.now() - startedAt,
      checkedAt: new Date().toISOString(),
      counts: { products: 0, tasks: 0, deliveries: 0, waste: 0, movements: 0, restaurants: 0 },
      error: 'Inicie sessão com conta Google para consultar métricas autenticadas no Firestore.'
    };
  }
  try {
    const [productsSnap, tasksSnap, deliveriesSnap, wasteSnap, movementsSnap, restaurantsSnap] =
      await Promise.all([
        getDocs(buildOwnerScopedQuery('products', uid)),
        getDocs(buildOwnerScopedQuery('tasks', uid)),
        getDocs(buildOwnerScopedQuery('deliveries', uid)),
        getDocs(buildOwnerScopedQuery('waste', uid)),
        getDocs(buildOwnerScopedQuery('movements', uid)),
        getDocs(buildOwnerScopedQuery('restaurants', uid))
      ]);

    return {
      connected: true,
      latencyMs: Date.now() - startedAt,
      checkedAt: new Date().toISOString(),
      counts: {
        products: productsSnap.size,
        tasks: tasksSnap.size,
        deliveries: deliveriesSnap.size,
        waste: wasteSnap.size,
        movements: movementsSnap.size,
        restaurants: restaurantsSnap.size
      }
    };
  } catch (error: any) {
    return {
      connected: false,
      latencyMs: Date.now() - startedAt,
      checkedAt: new Date().toISOString(),
      counts: {
        products: 0,
        tasks: 0,
        deliveries: 0,
        waste: 0,
        movements: 0,
        restaurants: 0
      },
      error: error?.message || 'Erro de comunicação com o Firestore'
    };
  }
}

export async function resetAndSeedFirestore(
  restaurantId: string = DEFAULT_RESTAURANT_ID
): Promise<{ seededProducts: number; seededTasks: number; seededDeliveries: number }> {
  const uid = getAuthenticatedUid();
  if (!uid) {
    throw new Error('Autenticação Firebase obrigatória para sincronizar dados iniciais.');
  }
  await Promise.all([
    ...INITIAL_PRODUCTS.map((prod) =>
      setDoc(
        doc(db, 'products', prod.id),
        stripUndefined({ ...prod, restaurantId, ownerId: uid }),
        { merge: true }
      )
    ),
    ...INITIAL_TASKS.map((t) =>
      setDoc(
        doc(db, 'tasks', t.id),
        stripUndefined({ ...t, restaurantId, ownerId: uid }),
        { merge: true }
      )
    ),
    ...INITIAL_DELIVERIES.map((d) =>
      setDoc(
        doc(db, 'deliveries', d.id),
        stripUndefined({ ...d, restaurantId, ownerId: uid }),
        { merge: true }
      )
    )
  ]);

  return {
    seededProducts: INITIAL_PRODUCTS.length,
    seededTasks: INITIAL_TASKS.length,
    seededDeliveries: INITIAL_DELIVERIES.length
  };
}
