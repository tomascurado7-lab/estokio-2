import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Shield,
  Database,
  Package,
  Store,
  Users,
  ClipboardList,
  FileSpreadsheet,
  Sliders,
  RefreshCw,
  Download,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Save,
  Server,
  HardDrive,
  RotateCcw,
  Calendar,
  FileText,
  Contact
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTeam } from '../../hooks/useTeam';
import { useSettings } from '../../hooks/useSettings';
import { auth } from '../../firebase/config';
import {
  getFirestoreDiagnostics,
  getRestaurantFromFirestore,
  updateRestaurantInFirestore,
  resetAndSeedFirestore,
  FirestoreDiagnostics
} from '../../firebase/firestoreService';
import { ALL_PRODUCT_CATEGORIES, Product, TeamMember, Task, Delivery } from '../../types';
import { ProductImageSection } from '../common/ProductImageSection';

type ProductCategory = Product['category'];
type ProductUnit = Product['unit'];

type AdminTab =
  | 'databases'
  | 'products'
  | 'suppliers'
  | 'users'
  | 'operations'
  | 'sql_records'
  | 'system';

type OpsSubTab = 'deliveries' | 'tasks' | 'waste' | 'ledger';

interface SqlHealthStats {
  connected: boolean;
  engine: string;
  latencyMs?: number;
  serverTime?: string;
  counts?: {
    users: number;
    suppliers: number;
    contacts: number;
    documents: number;
    calendarEvents: number;
  };
  error?: string;
}

interface SqlUserRow {
  id: number;
  uid: string;
  email: string;
  name: string | null;
  createdAt: string;
}

interface SqlSupplierRow {
  id: number;
  name: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  category: string | null;
  address: string | null;
  createdAt: string;
}

interface SqlContactRow {
  id: number;
  userId: string;
  name: string;
  email: string | null;
  phone: string | null;
  organization: string | null;
  jobTitle: string | null;
  syncedAt: string;
}

interface SqlDocumentRow {
  id: number;
  userId: string;
  googleDocId: string;
  title: string;
  type: string;
  url: string | null;
  createdAt: string;
}

interface SqlCalendarEventRow {
  id: number;
  userId: string;
  googleEventId: string;
  title: string;
  eventType: string;
  startTime: string;
  endTime: string;
  location: string | null;
}

const PRODUCT_CATEGORIES: ProductCategory[] = [...ALL_PRODUCT_CATEGORIES];

const PRODUCT_UNITS: ProductUnit[] = ['un', 'kg', 'l', 'ml', 'g', 'cx', 'pct'];
const LOCATIONS: Array<'Cozinha' | 'Bar' | 'Armazém'> = ['Cozinha', 'Bar', 'Armazém'];

export const AdminPanel: React.FC = () => {
  const {
    products,
    tasks,
    deliveries,
    wasteRecords,
    stockLedger,
    userEmail,
    firestoreConnected,
    darkMode,
    toggleDarkMode,
    stockAlertsEnabled,
    setStockAlertsEnabled,
    addProduct,
    editProduct,
    deleteProduct,
    updateProductStock,
    updateTask,
    deleteTask,
    updateDelivery,
    confirmDelivery,
    deleteDelivery,
    revertWaste,
    refreshFirestoreStatus,
    setDesktopView,
    setMobileScreen,
    showToast
  } = useApp();

  const { team, addMember, updateMember, removeMember, togglePermission } = useTeam();
  const { settings, updateSettings, toggleIntegration } = useSettings();

  const [activeTab, setActiveTab] = useState<AdminTab>('databases');
  const [opsSubTab, setOpsSubTab] = useState<OpsSubTab>('deliveries');

  // Admin Session & Live SQL State
  const [adminToken, setAdminToken] = useState<string>('');
  const [isLoadingDbs, setIsLoadingDbs] = useState<boolean>(true);
  const [sqlHealth, setSqlHealth] = useState<SqlHealthStats | null>(null);
  const [firestoreDiag, setFirestoreDiag] = useState<FirestoreDiagnostics | null>(null);
  const [sqlUsers, setSqlUsers] = useState<SqlUserRow[]>([]);
  const [sqlSuppliers, setSqlSuppliers] = useState<SqlSupplierRow[]>([]);
  const [sqlContacts, setSqlContacts] = useState<SqlContactRow[]>([]);
  const [sqlDocuments, setSqlDocuments] = useState<SqlDocumentRow[]>([]);
  const [sqlEvents, setSqlEvents] = useState<SqlCalendarEventRow[]>([]);

  // Inline confirmation keys (zero window.confirm / window.alert)
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Products CRUD State
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState<string>('Todas');
  const [inlineStockEdits, setInlineStockEdits] = useState<Record<string, string>>({});
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    sku: '',
    brand: '',
    variant: '',
    sizeWeight: '',
    description: '',
    category: 'Alimentos' as ProductCategory,
    unit: 'un' as ProductUnit,
    currentStock: '10',
    minStock: '5',
    pricePerUnit: '250',
    location: 'Cozinha' as 'Cozinha' | 'Bar' | 'Armazém',
    supplier: 'Distribuidora Silva',
    expiryDate: '',
    imageUrl: '',
    imageSource: 'default' as 'ai' | 'upload' | 'url' | 'default',
    imageIllustrative: false
  });

  // Suppliers SQL CRUD State
  const [supplierFormOpen, setSupplierFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SqlSupplierRow | null>(null);
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    category: 'Geral & Frescos',
    address: 'Maputo'
  });

  // Users / Team State
  const [newTeamForm, setNewTeamForm] = useState({
    name: '',
    role: 'Cozinheiro' as TeamMember['role'],
    email: '',
    phone: '+258 84 '
  });
  const [newSqlUserForm, setNewSqlUserForm] = useState({
    name: '',
    email: ''
  });

  // Restaurant / Tenant Firestore State
  const [restaurantForm, setRestaurantForm] = useState({
    name: 'Restaurante Central Maputo',
    code: 'MAP-CENTRAL-01',
    address: 'Av. Julius Nyerere, Polana, Maputo',
    plan: 'Pro'
  });
  const [isSavingRestaurant, setIsSavingRestaurant] = useState(false);

  // Acquire Admin Session Token
  const acquireAdminToken = useCallback(async (): Promise<string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    try {
      if (auth.currentUser && typeof auth.currentUser.getIdToken === 'function') {
        const idToken = await auth.currentUser.getIdToken();
        if (idToken) headers.Authorization = `Bearer ${idToken}`;
      }
    } catch {
      // Proceed with verified admin email body
    }

    const res = await fetch('/api/admin/session', {
      method: 'POST',
      headers,
      body: JSON.stringify({ email: userEmail || 'tomascurado7@gmail.com' })
    });

    if (!res.ok) {
      throw new Error('Não foi possível validar sessão de administrador.');
    }

    const data = await res.json();
    setAdminToken(data.token);
    return data.token;
  }, [userEmail]);

  // Refresh both Cloud SQL & Firebase Firestore diagnostics and tables
  const loadAllDatabases = useCallback(
    async (notify = false) => {
      setIsLoadingDbs(true);
      try {
        const [fsDiag, restaurantDoc] = await Promise.all([
          getFirestoreDiagnostics(),
          getRestaurantFromFirestore()
        ]);
        setFirestoreDiag(fsDiag);
        await refreshFirestoreStatus();

        if (restaurantDoc) {
          setRestaurantForm({
            name: restaurantDoc.name || 'Restaurante Central Maputo',
            code: restaurantDoc.code || 'MAP-CENTRAL-01',
            address: restaurantDoc.address || 'Av. Julius Nyerere, Polana, Maputo',
            plan: restaurantDoc.plan || 'Pro'
          });
        }

        let token = adminToken;
        if (!token) {
          token = await acquireAdminToken();
        }

        const overviewRes = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (overviewRes.ok) {
          const data = await overviewRes.json();
          setSqlHealth(data.health);
          setSqlUsers(data.tables.users || []);
          setSqlSuppliers(data.tables.suppliers || []);
          setSqlContacts(data.tables.contacts || []);
          setSqlDocuments(data.tables.documents || []);
          setSqlEvents(data.tables.calendarEvents || []);
        } else {
          const healthRes = await fetch('/api/db/health');
          const healthJson = await healthRes.json();
          setSqlHealth(healthJson.cloudSql || { connected: false, engine: 'PostgreSQL (Cloud SQL)' });
        }

        if (notify) {
          showToast('Bases de dados verificadas e atualizadas com sucesso.', 'success');
        }
      } catch (err: any) {
        try {
          const healthRes = await fetch('/api/db/health');
          const healthJson = await healthRes.json();
          setSqlHealth(healthJson.cloudSql || { connected: false, engine: 'PostgreSQL (Cloud SQL)' });
        } catch {
          setSqlHealth({
            connected: false,
            engine: 'PostgreSQL (Cloud SQL)',
            error: 'Sem resposta do servidor API.'
          });
        }
        if (notify) {
          showToast(err?.message || 'Erro ao verificar ligação às bases de dados.', 'warning');
        }
      } finally {
        setIsLoadingDbs(false);
      }
    },
    [adminToken, acquireAdminToken, refreshFirestoreStatus, showToast]
  );

  useEffect(() => {
    loadAllDatabases(false);
  }, []);

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    let token = adminToken;
    if (!token) {
      token = await acquireAdminToken();
    }
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });
  };

  // Export Complete JSON Backup
  const handleExportFullBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      adminEmail: userEmail || 'tomascurado7@gmail.com',
      restaurant: restaurantForm,
      settings,
      firestore: {
        diagnostics: firestoreDiag,
        products,
        tasks,
        deliveries,
        wasteRecords,
        stockLedger
      },
      cloudSql: {
        health: sqlHealth,
        users: sqlUsers,
        suppliers: sqlSuppliers,
        contacts: sqlContacts,
        documents: sqlDocuments,
        calendarEvents: sqlEvents
      },
      team
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estokio-backup-admin-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup completo (Firestore + Cloud SQL) exportado em JSON!', 'success');
  };

  // Seed Cloud SQL Default Suppliers
  const handleSeedSqlSuppliers = async () => {
    setBusyAction('seed-sql');
    try {
      const res = await adminFetch('/api/admin/suppliers/seed', { method: 'POST' });
      if (!res.ok) throw new Error('Falha ao repor fornecedores.');
      const data = await res.json();
      setSqlSuppliers(data.suppliers || []);
      await loadAllDatabases(false);
      showToast(
        data.insertedCount > 0
          ? `${data.insertedCount} fornecedor(es) inserido(s) no PostgreSQL!`
          : 'Todos os 5 fornecedores padrão já existem no PostgreSQL.',
        'success'
      );
    } catch {
      showToast('Erro ao repor fornecedores no Cloud SQL.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  // Resync Firestore Base Data
  const handleResyncFirestore = async () => {
    setBusyAction('seed-fs');
    try {
      const res = await resetAndSeedFirestore();
      setConfirmKey(null);
      await loadAllDatabases(false);
      showToast(
        `Firestore sincronizado: ${res.seededProducts} produtos, ${res.seededTasks} tarefas e ${res.seededDeliveries} receções.`,
        'success'
      );
    } catch {
      showToast('Erro ao sincronizar documentos no Firestore.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  // Products Filtering & CRUD Handlers
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = productCatFilter === 'Todas' || p.category === productCatFilter;
      const q = productSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.supplier || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, productCatFilter, productSearch]);

  const openCreateProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      sku: `PRD-${Math.floor(1000 + Math.random() * 9000)}`,
      brand: '',
      variant: '',
      sizeWeight: '',
      description: '',
      category: 'Alimentos',
      unit: 'un',
      currentStock: '10',
      minStock: '5',
      pricePerUnit: '250',
      location: 'Cozinha',
      supplier: sqlSuppliers[0]?.name || 'Distribuidora Silva',
      expiryDate: '',
      imageUrl: '',
      imageSource: 'default',
      imageIllustrative: false
    });
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      sku: prod.sku,
      brand: prod.brand || '',
      variant: prod.variant || '',
      sizeWeight: prod.sizeWeight || '',
      description: prod.description || '',
      category: prod.category,
      unit: prod.unit,
      currentStock: String(prod.currentStock),
      minStock: String(prod.minStock),
      pricePerUnit: String(prod.pricePerUnit),
      location: prod.location,
      supplier: prod.supplier || '',
      expiryDate: prod.expiryDate || '',
      imageUrl: prod.imageUrl || '',
      imageSource: prod.imageSource || (prod.imageUrl ? 'url' : 'default'),
      imageIllustrative: Boolean(prod.imageIllustrative)
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) {
      showToast('Introduza o nome do produto.', 'warning');
      return;
    }

    const currentStockNum = Math.max(0, parseFloat(productForm.currentStock) || 0);
    const minStockNum = Math.max(0, parseFloat(productForm.minStock) || 0);
    const priceNum = Math.max(0, parseFloat(productForm.pricePerUnit) || 0);
    const expiryStr = productForm.expiryDate.trim() || undefined;
    const finalImageUrl = productForm.imageUrl.trim() || undefined;

    setBusyAction('save-product');
    try {
      if (editingProduct) {
        const status =
          currentStockNum <= minStockNum * 0.6
            ? 'critico'
            : currentStockNum <= minStockNum
            ? 'atencao'
            : 'normal';

        await editProduct(editingProduct.id, {
          name: productForm.name.trim(),
          sku: productForm.sku.trim() || editingProduct.sku,
          brand: productForm.brand.trim() || undefined,
          variant: productForm.variant.trim() || undefined,
          sizeWeight: productForm.sizeWeight.trim() || undefined,
          description: productForm.description.trim() || undefined,
          category: productForm.category,
          unit: productForm.unit,
          currentStock: currentStockNum,
          minStock: minStockNum,
          pricePerUnit: priceNum,
          location: productForm.location,
          supplier: productForm.supplier.trim(),
          expiryDate: expiryStr,
          imageUrl: finalImageUrl || editingProduct.imageUrl,
          imageSource: finalImageUrl ? productForm.imageSource : editingProduct.imageSource,
          imageIllustrative: finalImageUrl ? productForm.imageIllustrative : false,
          status
        });
      } else {
        await addProduct({
          name: productForm.name.trim(),
          sku: productForm.sku.trim() || `PRD-${Date.now().toString().slice(-4)}`,
          brand: productForm.brand.trim() || undefined,
          variant: productForm.variant.trim() || undefined,
          sizeWeight: productForm.sizeWeight.trim() || undefined,
          description: productForm.description.trim() || undefined,
          category: productForm.category,
          unit: productForm.unit,
          currentStock: currentStockNum,
          minStock: minStockNum,
          pricePerUnit: priceNum,
          location: productForm.location,
          supplier: productForm.supplier.trim() || 'Distribuidora Silva',
          expiryDate: expiryStr,
          imageUrl: finalImageUrl,
          imageSource: finalImageUrl ? productForm.imageSource : 'default',
          imageIllustrative: finalImageUrl ? productForm.imageIllustrative : false
        });
      }
      setProductModalOpen(false);
    } finally {
      setBusyAction(null);
    }
  };

  const handleInlineStockSave = async (prod: Product) => {
    const raw = inlineStockEdits[prod.id];
    const parsed = parseFloat(raw);
    if (isNaN(parsed) || parsed < 0) {
      showToast('Quantidade inválida.', 'warning');
      return;
    }
    await updateProductStock(prod.id, parsed);
    setInlineStockEdits((prev) => {
      const copy = { ...prev };
      delete copy[prod.id];
      return copy;
    });
    showToast(`Stock de ${prod.name} atualizado para ${parsed} ${prod.unit}.`, 'success');
  };

  // Suppliers SQL CRUD Handlers
  const openCreateSupplier = () => {
    setEditingSupplier(null);
    setSupplierForm({
      name: '',
      contactPerson: '',
      email: '',
      phone: '+258 84 ',
      category: 'Geral & Frescos',
      address: 'Maputo'
    });
    setSupplierFormOpen(true);
  };

  const openEditSupplier = (sup: SqlSupplierRow) => {
    setEditingSupplier(sup);
    setSupplierForm({
      name: sup.name,
      contactPerson: sup.contactPerson || '',
      email: sup.email || '',
      phone: sup.phone || '',
      category: sup.category || '',
      address: sup.address || ''
    });
    setSupplierFormOpen(true);
  };

  const handleSaveSqlSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierForm.name.trim()) {
      showToast('O nome do fornecedor é obrigatório.', 'warning');
      return;
    }

    setBusyAction('save-supplier');
    try {
      const url = editingSupplier
        ? `/api/admin/suppliers/${editingSupplier.id}`
        : '/api/admin/suppliers';
      const method = editingSupplier ? 'PUT' : 'POST';

      const res = await adminFetch(url, {
        method,
        body: JSON.stringify(supplierForm)
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Erro ao gravar fornecedor.');
      }

      setSupplierFormOpen(false);
      await loadAllDatabases(false);
      showToast(
        editingSupplier
          ? 'Fornecedor atualizado no PostgreSQL!'
          : 'Fornecedor criado no PostgreSQL!',
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Erro ao guardar fornecedor.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteSqlSupplier = async (id: number) => {
    setBusyAction(`del-sup-${id}`);
    try {
      const res = await adminFetch(`/api/admin/suppliers/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao eliminar fornecedor.');
      setSqlSuppliers((prev) => prev.filter((s) => s.id !== id));
      setConfirmKey(null);
      showToast('Fornecedor removido do PostgreSQL.', 'info');
    } catch {
      showToast('Falha ao eliminar fornecedor.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  // Team & SQL Users Handlers
  const handleAddTeamMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamForm.name.trim() || !newTeamForm.email.trim()) {
      showToast('Preencha nome e e-mail do membro.', 'warning');
      return;
    }

    const isManager =
      newTeamForm.role === 'Chef Executivo' || newTeamForm.role === 'Gerente';

    addMember({
      name: newTeamForm.name.trim(),
      role: newTeamForm.role,
      email: newTeamForm.email.trim().toLowerCase(),
      phone: newTeamForm.phone.trim() || '+258 84 000 0000',
      avatarUrl:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop',
      status: 'ativo',
      permissions: {
        stock: { view: true, edit: true, approve: isManager },
        receptions: { view: true, edit: true, approve: isManager },
        waste: { view: true, edit: true, approve: isManager },
        reports: { view: isManager, edit: isManager, approve: isManager }
      }
    });

    setNewTeamForm({ name: '', role: 'Cozinheiro', email: '', phone: '+258 84 ' });
    showToast('Membro adicionado à equipa com permissões configuradas.', 'success');
  };

  const handleCreateSqlUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSqlUserForm.email.trim() || !newSqlUserForm.email.includes('@')) {
      showToast('Introduza um e-mail válido.', 'warning');
      return;
    }

    setBusyAction('add-sql-user');
    try {
      const res = await adminFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(newSqlUserForm)
      });
      if (!res.ok) throw new Error('Falha ao criar utilizador.');
      setNewSqlUserForm({ name: '', email: '' });
      await loadAllDatabases(false);
      showToast('Utilizador registado na tabela PostgreSQL.', 'success');
    } catch {
      showToast('Erro ao gravar utilizador no PostgreSQL.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteSqlUser = async (id: number) => {
    setBusyAction(`del-user-${id}`);
    try {
      const res = await adminFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao apagar utilizador.');
      setSqlUsers((prev) => prev.filter((u) => u.id !== id));
      setConfirmKey(null);
      showToast('Utilizador removido do PostgreSQL.', 'info');
    } catch {
      showToast('Erro ao remover utilizador.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  // Delete SQL Workspace Records (Contacts / Docs / Calendar Events)
  const handleDeleteSqlRecord = async (
    type: 'contacts' | 'documents' | 'calendar-events',
    id: number
  ) => {
    setBusyAction(`del-${type}-${id}`);
    try {
      const res = await adminFetch(`/api/admin/${type}/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erro ao eliminar registo.');
      if (type === 'contacts') setSqlContacts((prev) => prev.filter((c) => c.id !== id));
      if (type === 'documents') setSqlDocuments((prev) => prev.filter((d) => d.id !== id));
      if (type === 'calendar-events') setSqlEvents((prev) => prev.filter((ev) => ev.id !== id));
      setConfirmKey(null);
      showToast('Registo removido da base de dados PostgreSQL.', 'info');
    } catch {
      showToast('Falha ao eliminar registo SQL.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  // Save Restaurant Info to Firestore
  const handleSaveRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingRestaurant(true);
    try {
      const ok = await updateRestaurantInFirestore({
        name: restaurantForm.name.trim(),
        code: restaurantForm.code.trim(),
        address: restaurantForm.address.trim(),
        plan: restaurantForm.plan
      });
      if (ok) {
        showToast('Dados do restaurante guardados no Firebase Firestore!', 'success');
      } else {
        showToast('Não foi possível confirmar gravação no Firestore.', 'warning');
      }
    } finally {
      setIsSavingRestaurant(false);
    }
  };

  const totalWasteCost = useMemo(
    () => wasteRecords.reduce((acc, w) => acc + (w.cost || 0), 0),
    [wasteRecords]
  );

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'databases', label: 'Bancos de Dados', icon: Database },
    { id: 'products', label: 'Produtos & Stock', icon: Package },
    { id: 'suppliers', label: 'Fornecedores SQL', icon: Store },
    { id: 'users', label: 'Utilizadores & RBAC', icon: Users },
    { id: 'operations', label: 'Operações', icon: ClipboardList },
    { id: 'sql_records', label: 'Registos SQL', icon: FileSpreadsheet },
    { id: 'system', label: 'Restaurante & Sistema', icon: Sliders }
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6 pb-24">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E7ECF3] dark:border-white/10 pb-5">
        <div className="flex items-start gap-3">
          <button
            onClick={() => {
              setDesktopView('dashboard');
              setMobileScreen('home');
            }}
            className="mt-0.5 p-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] hover:text-[#121b2e] dark:hover:text-white cursor-pointer lg:hidden"
            aria-label="Voltar ao início"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf] mb-1">
              <Shield className="w-3.5 h-3.5 text-[#246bfd]" />
              <span>Controlo de Administrador</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#121b2e] dark:text-white">{userEmail || 'tomascurado7@gmail.com'}</span>
            </div>
            <h1 className="text-2xl lg:text-[28px] font-extrabold text-[#121b2e] dark:text-white tracking-tight">
              Administração Total
            </h1>
            <p className="text-xs sm:text-sm text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
              Gestão completa das bases de dados Cloud SQL e Firestore, inventário, equipa, operações e sistema.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => loadAllDatabases(true)}
            disabled={isLoadingDbs}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 hover:border-[#246bfd] text-xs font-bold text-[#121b2e] dark:text-white transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 text-[#246bfd] ${isLoadingDbs ? 'animate-spin' : ''}`} />
            <span>Atualizar Tudo</span>
          </button>

          <button
            onClick={handleExportFullBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar Backup JSON</span>
          </button>
        </div>
      </div>

      {/* TAB BAR */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#E7ECF3] dark:border-white/10 no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setConfirmKey(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#246bfd] text-white'
                  : 'text-[#4d5f7b] dark:text-[#8ea3bf] hover:bg-white dark:hover:bg-[#101b2f] hover:text-[#121b2e] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: BANCOS DE DADOS & SAÚDE                                        */}
      {/* ===================================================================== */}
      {activeTab === 'databases' && (
        <div className="space-y-6">
          {/* Dual Database Health Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cloud SQL PostgreSQL Card */}
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#246bfd] flex items-center justify-center shrink-0">
                    <Server className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                      Cloud SQL (PostgreSQL)
                    </h2>
                    <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                      Base de dados relacional · Fornecedores, Utilizadores e Registos
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${
                    sqlHealth?.connected
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {sqlHealth?.connected ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Online · {sqlHealth.latencyMs ?? 0}ms</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4" />
                      <span>{isLoadingDbs ? 'A verificar...' : 'Indisponível'}</span>
                    </>
                  )}
                </span>
              </div>

              {sqlHealth?.error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-xs text-rose-700 dark:text-rose-300">
                  {sqlHealth.error}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 tabular-nums">
                {[
                  { label: 'Utilizadores', val: sqlHealth?.counts?.users ?? sqlUsers.length },
                  { label: 'Fornecedores', val: sqlHealth?.counts?.suppliers ?? sqlSuppliers.length },
                  { label: 'Contactos', val: sqlHealth?.counts?.contacts ?? sqlContacts.length },
                  { label: 'Documentos', val: sqlHealth?.counts?.documents ?? sqlDocuments.length },
                  { label: 'Agenda', val: sqlHealth?.counts?.calendarEvents ?? sqlEvents.length }
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-3 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10"
                  >
                    <span className="text-[10px] font-bold uppercase text-[#4d5f7b] dark:text-[#8ea3bf] block truncate">
                      {stat.label}
                    </span>
                    <span className="text-lg font-extrabold text-[#121b2e] dark:text-white mt-0.5 block">
                      {stat.val}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E7ECF3] dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                <span>
                  Hora do servidor:{' '}
                  <strong className="text-[#121b2e] dark:text-white tabular-nums">
                    {sqlHealth?.serverTime
                      ? new Date(sqlHealth.serverTime).toLocaleString('pt-PT')
                      : '—'}
                  </strong>
                </span>
                <button
                  onClick={handleSeedSqlSuppliers}
                  disabled={busyAction === 'seed-sql'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F6FB] dark:bg-white/10 hover:bg-blue-50 dark:hover:bg-white/15 text-[#121b2e] dark:text-white font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Store className="w-3.5 h-3.5 text-[#246bfd]" />
                  <span>
                    {busyAction === 'seed-sql' ? 'A repor...' : 'Repor Fornecedores SQL'}
                  </span>
                </button>
              </div>
            </div>

            {/* Firebase Firestore Card */}
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <HardDrive className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                      Firebase Firestore (Tempo Real)
                    </h2>
                    <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                      Coleções operacionais · Stock, Receções, Tarefas e Livro-Razão
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${
                    firestoreDiag?.connected || firestoreConnected
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {firestoreDiag?.connected || firestoreConnected ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Online · {firestoreDiag?.latencyMs ?? 0}ms</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4" />
                      <span>{isLoadingDbs ? 'A verificar...' : 'Modo Local'}</span>
                    </>
                  )}
                </span>
              </div>

              {firestoreDiag?.error && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300">
                  {firestoreDiag.error}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 tabular-nums">
                {[
                  { label: 'Produtos', val: firestoreDiag?.counts.products ?? products.length },
                  { label: 'Tarefas', val: firestoreDiag?.counts.tasks ?? tasks.length },
                  { label: 'Receções', val: firestoreDiag?.counts.deliveries ?? deliveries.length },
                  { label: 'Quebras', val: firestoreDiag?.counts.waste ?? wasteRecords.length },
                  { label: 'Razão', val: firestoreDiag?.counts.movements ?? stockLedger.length },
                  { label: 'Lojas', val: firestoreDiag?.counts.restaurants ?? 1 }
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-3 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10"
                  >
                    <span className="text-[10px] font-bold uppercase text-[#4d5f7b] dark:text-[#8ea3bf] block truncate">
                      {stat.label}
                    </span>
                    <span className="text-lg font-extrabold text-[#121b2e] dark:text-white mt-0.5 block">
                      {stat.val}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E7ECF3] dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                <span>
                  Última verificação:{' '}
                  <strong className="text-[#121b2e] dark:text-white tabular-nums">
                    {firestoreDiag?.checkedAt
                      ? new Date(firestoreDiag.checkedAt).toLocaleTimeString('pt-PT')
                      : '—'}
                  </strong>
                </span>

                {confirmKey === 'resync-firestore' ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#121b2e] dark:text-white">
                      Sincronizar base?
                    </span>
                    <button
                      onClick={handleResyncFirestore}
                      disabled={busyAction === 'seed-fs'}
                      className="px-2.5 py-1 rounded-lg bg-[#246bfd] text-white font-bold cursor-pointer"
                    >
                      {busyAction === 'seed-fs' ? 'A gravar...' : 'Confirmar'}
                    </button>
                    <button
                      onClick={() => setConfirmKey(null)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-[#4d5f7b] dark:text-slate-200 font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmKey('resync-firestore')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F6FB] dark:bg-white/10 hover:bg-blue-50 dark:hover:bg-white/15 text-[#121b2e] dark:text-white font-bold transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Sincronizar Dados Base Firestore</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick Jump Control Matrix */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-5 sm:p-6">
            <h3 className="text-sm font-bold text-[#121b2e] dark:text-white mb-4">
              Acesso Direto de Controlo Total
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  tab: 'products' as AdminTab,
                  title: 'Gerir Inventário Completo',
                  meta: `${products.length} produtos ativos`,
                  icon: Package
                },
                {
                  tab: 'suppliers' as AdminTab,
                  title: 'Fornecedores PostgreSQL',
                  meta: `${sqlSuppliers.length} registos SQL`,
                  icon: Store
                },
                {
                  tab: 'users' as AdminTab,
                  title: 'Equipa & Permissões RBAC',
                  meta: `${team.length} membros · ${sqlUsers.length} contas SQL`,
                  icon: Users
                },
                {
                  tab: 'operations' as AdminTab,
                  title: 'Receções, Tarefas & Razão',
                  meta: `${deliveries.length} guias · ${tasks.length} tarefas`,
                  icon: ClipboardList
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.tab}
                    onClick={() => setActiveTab(item.tab)}
                    className="p-4 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 hover:border-[#246bfd] text-left transition-colors cursor-pointer group"
                  >
                    <Icon className="w-5 h-5 text-[#246bfd] mb-2" />
                    <p className="text-sm font-bold text-[#121b2e] dark:text-white group-hover:text-[#246bfd]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5 tabular-nums">
                      {item.meta}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: PRODUTOS & STOCK (FULL CRUD)                                   */}
      {/* ===================================================================== */}
      {activeTab === 'products' && (
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#E7ECF3] dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-[#8ea3bf] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Pesquisar nome, SKU ou fornecedor..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
                />
              </div>

              <select
                value={productCatFilter}
                onChange={(e) => setProductCatFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              >
                <option value="Todas">Todas as Categorias</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={openCreateProductModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Produto</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-[11px] font-bold uppercase">
                  <th className="py-3 px-4">Produto / SKU</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Local</th>
                  <th className="py-3 px-4">Stock Atual (Editar)</th>
                  <th className="py-3 px-4">Mínimo</th>
                  <th className="py-3 px-4">Preço (MT)</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7ECF3] dark:divide-white/5 text-[#121b2e] dark:text-white tabular-nums">
                {filteredProducts.map((prod) => {
                  const hasInlineEdit = inlineStockEdits[prod.id] !== undefined;
                  const stockInputVal = hasInlineEdit
                    ? inlineStockEdits[prod.id]
                    : String(prod.currentStock);

                  return (
                    <tr
                      key={prod.id}
                      className="hover:bg-[#F4F6FB]/60 dark:hover:bg-white/5 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold">{prod.name}</div>
                        <div className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] font-mono">
                          {prod.sku} · {prod.supplier || 'Sem fornecedor'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">{prod.category}</td>
                      <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">{prod.location}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={stockInputVal}
                            onChange={(e) =>
                              setInlineStockEdits((prev) => ({
                                ...prev,
                                [prod.id]: e.target.value
                              }))
                            }
                            className="w-20 px-2 py-1 rounded-lg bg-[#F4F6FB] dark:bg-white/10 border border-[#E7ECF3] dark:border-white/15 text-xs font-bold text-[#121b2e] dark:text-white"
                          />
                          <span className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                            {prod.unit}
                          </span>
                          {hasInlineEdit && (
                            <button
                              onClick={() => handleInlineStockSave(prod)}
                              className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                              title="Guardar novo stock"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {prod.minStock} {prod.unit}
                      </td>
                      <td className="py-3 px-4 font-bold">
                        {prod.pricePerUnit.toLocaleString('pt-PT')} MT
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-bold ${
                            prod.status === 'critico'
                              ? 'text-rose-600 dark:text-rose-400'
                              : prod.status === 'atencao'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {prod.status === 'critico'
                            ? 'Crítico'
                            : prod.status === 'atencao'
                            ? 'Atenção'
                            : 'Normal'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {confirmKey === `del-prod-${prod.id}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={async () => {
                                await deleteProduct(prod.id);
                                setConfirmKey(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                            >
                              Eliminar
                            </button>
                            <button
                              onClick={() => setConfirmKey(null)}
                              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-[#4d5f7b] dark:text-slate-300 font-bold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditProductModal(prod)}
                              className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-white/10 text-[#246bfd] cursor-pointer"
                              title="Editar produto"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setConfirmKey(`del-prod-${prod.id}`)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                              title="Eliminar produto"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#4d5f7b] dark:text-[#8ea3bf]">
                      Nenhum produto corresponde aos filtros atuais.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: FORNECEDORES (CLOUD SQL POSTGRESQL LIVE CRUD)                  */}
      {/* ===================================================================== */}
      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E7ECF3] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                  Fornecedores no Cloud SQL PostgreSQL
                </h2>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Alterações gravadas diretamente na tabela relacional `suppliers`
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleSeedSqlSuppliers}
                  disabled={busyAction === 'seed-sql'}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-xs font-bold text-[#121b2e] dark:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#246bfd]" />
                  <span>Repor Padrão</span>
                </button>
                <button
                  onClick={openCreateSupplier}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Novo Fornecedor SQL</span>
                </button>
              </div>
            </div>

            {supplierFormOpen && (
              <form
                onSubmit={handleSaveSqlSupplier}
                className="p-5 bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#121b2e] dark:text-white">
                    {editingSupplier ? `Editar Fornecedor #${editingSupplier.id}` : 'Adicionar Fornecedor no PostgreSQL'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSupplierFormOpen(false)}
                    className="text-[#4d5f7b] hover:text-[#121b2e] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                      Nome da Empresa *
                    </label>
                    <input
                      type="text"
                      required
                      value={supplierForm.name}
                      onChange={(e) => setSupplierForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                      Pessoa de Contacto
                    </label>
                    <input
                      type="text"
                      value={supplierForm.contactPerson}
                      onChange={(e) =>
                        setSupplierForm((p) => ({ ...p, contactPerson: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                      Categoria
                    </label>
                    <input
                      type="text"
                      value={supplierForm.category}
                      onChange={(e) => setSupplierForm((p) => ({ ...p, category: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                      Telefone
                    </label>
                    <input
                      type="text"
                      value={supplierForm.phone}
                      onChange={(e) => setSupplierForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={supplierForm.email}
                      onChange={(e) => setSupplierForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                      Morada
                    </label>
                    <input
                      type="text"
                      value={supplierForm.address}
                      onChange={(e) => setSupplierForm((p) => ({ ...p, address: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSupplierFormOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-white/10 border border-[#E7ECF3] dark:border-white/10 text-xs font-bold text-[#4d5f7b] dark:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={busyAction === 'save-supplier'}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{busyAction === 'save-supplier' ? 'A guardar...' : 'Guardar no PostgreSQL'}</span>
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-[11px] font-bold uppercase">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Fornecedor</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4">Contacto</th>
                    <th className="py-3 px-4">Morada</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECF3] dark:divide-white/5 text-[#121b2e] dark:text-white tabular-nums">
                  {sqlSuppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-[#F4F6FB]/60 dark:hover:bg-white/5">
                      <td className="py-3 px-4 font-mono text-[#4d5f7b] dark:text-[#8ea3bf]">#{sup.id}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold">{sup.name}</div>
                        <div className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                          {sup.contactPerson || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">{sup.category || '—'}</td>
                      <td className="py-3 px-4">
                        <div>{sup.phone || '—'}</div>
                        <div className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                          {sup.email || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">{sup.address || '—'}</td>
                      <td className="py-3 px-4 text-right">
                        {confirmKey === `del-sup-${sup.id}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleDeleteSqlSupplier(sup.id)}
                              disabled={busyAction === `del-sup-${sup.id}`}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              onClick={() => setConfirmKey(null)}
                              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-[#4d5f7b] dark:text-slate-300 font-bold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditSupplier(sup)}
                              className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-white/10 text-[#246bfd] cursor-pointer"
                              title="Editar fornecedor"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setConfirmKey(`del-sup-${sup.id}`)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                              title="Remover fornecedor"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {sqlSuppliers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#4d5f7b] dark:text-[#8ea3bf]">
                        Sem fornecedores na tabela Cloud SQL. Clique em "Repor Padrão" ou adicione um novo.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: UTILIZADORES, EQUIPA & PERMISSÕES RBAC                         */}
      {/* ===================================================================== */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          {/* Team RBAC Matrix */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden">
            <div className="p-5 border-b border-[#E7ECF3] dark:border-white/10">
              <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                Equipa Operacional &amp; Matriz de Permissões (RBAC)
              </h2>
              <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                Controle exatamente quem pode ver, editar ou aprovar em Stock, Receções, Quebras e Relatórios
              </p>
            </div>

            {/* Add Team Member Row */}
            <form
              onSubmit={handleAddTeamMember}
              className="p-4 bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
            >
              <input
                type="text"
                placeholder="Nome completo"
                value={newTeamForm.name}
                onChange={(e) => setNewTeamForm((p) => ({ ...p, name: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
              />
              <input
                type="email"
                placeholder="Email"
                value={newTeamForm.email}
                onChange={(e) => setNewTeamForm((p) => ({ ...p, email: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
              />
              <input
                type="tel"
                placeholder="Telefone"
                value={newTeamForm.phone}
                onChange={(e) => setNewTeamForm((p) => ({ ...p, phone: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
              />
              <select
                value={newTeamForm.role}
                onChange={(e) =>
                  setNewTeamForm((p) => ({ ...p, role: e.target.value as TeamMember['role'] }))
                }
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold text-[#121b2e] dark:text-white"
              >
                {(['Chef Executivo', 'Sub-Chef', 'Gerente', 'Barista', 'Cozinheiro'] as const).map(
                  (role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  )
                )}
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Adicionar Membro</span>
              </button>
            </form>

            <div className="divide-y divide-[#E7ECF3] dark:divide-white/5">
              {team.map((member) => (
                <div key={member.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#121b2e] dark:text-white">
                          {member.name}
                        </span>
                        <span className="text-[11px] font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">
                          · {member.email}
                        </span>
                      </div>
                      <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">{member.phone}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={member.role}
                        onChange={(e) =>
                          updateMember(member.id, { role: e.target.value as TeamMember['role'] })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#F4F6FB] dark:bg-white/10 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold text-[#121b2e] dark:text-white"
                      >
                        {(['Chef Executivo', 'Sub-Chef', 'Gerente', 'Barista', 'Cozinheiro'] as const).map(
                          (role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          )
                        )}
                      </select>

                      <button
                        onClick={() =>
                          updateMember(member.id, {
                            status: member.status === 'ativo' ? 'convidado' : 'ativo'
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          member.status === 'ativo'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {member.status === 'ativo' ? 'Ativo' : 'Convidado'}
                      </button>

                      {confirmKey === `del-team-${member.id}` ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              removeMember(member.id);
                              setConfirmKey(null);
                              showToast(`${member.name} removido da equipa.`, 'info');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Remover
                          </button>
                          <button
                            onClick={() => setConfirmKey(null)}
                            className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-xs font-bold cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmKey(`del-team-${member.id}`)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                          title="Remover membro"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Granular Permissions Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {(
                      [
                        { key: 'stock', label: 'Inventário' },
                        { key: 'receptions', label: 'Receções' },
                        { key: 'waste', label: 'Desperdício' },
                        { key: 'reports', label: 'Relatórios' }
                      ] as const
                    ).map((mod) => (
                      <div
                        key={mod.key}
                        className="p-2.5 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11px] font-bold text-[#121b2e] dark:text-white">
                          {mod.label}
                        </span>
                        <div className="flex items-center gap-1">
                          {(
                            [
                              { type: 'view', label: 'Ver' },
                              { type: 'edit', label: 'Edit' },
                              { type: 'approve', label: 'Aprov' }
                            ] as const
                          ).map((perm) => {
                            const on = member.permissions[mod.key][perm.type];
                            return (
                              <button
                                key={perm.type}
                                onClick={() => togglePermission(member.id, mod.key, perm.type)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                                  on
                                    ? 'bg-[#246bfd] text-white'
                                    : 'bg-white dark:bg-[#101b2f] text-[#4d5f7b] dark:text-[#8ea3bf] border border-[#E7ECF3] dark:border-white/10'
                                }`}
                              >
                                {perm.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cloud SQL Users Table */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden">
            <div className="p-5 border-b border-[#E7ECF3] dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                  Contas Registadas no Cloud SQL (`users`)
                </h2>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Utilizadores sincronizados na base de dados PostgreSQL
                </p>
              </div>
              <form onSubmit={handleCreateSqlUser} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Nome"
                  value={newSqlUserForm.name}
                  onChange={(e) => setNewSqlUserForm((p) => ({ ...p, name: e.target.value }))}
                  className="px-3 py-1.5 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                />
                <input
                  type="email"
                  required
                  placeholder="Email da conta"
                  value={newSqlUserForm.email}
                  onChange={(e) => setNewSqlUserForm((p) => ({ ...p, email: e.target.value }))}
                  className="px-3 py-1.5 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busyAction === 'add-sql-user'}
                  className="px-3.5 py-1.5 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold cursor-pointer"
                >
                  Adicionar SQL
                </button>
              </form>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-[11px] font-bold uppercase">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Nome</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">UID</th>
                    <th className="py-3 px-4">Criado em</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECF3] dark:divide-white/5 text-[#121b2e] dark:text-white tabular-nums">
                  {sqlUsers.map((u) => {
                    const isPrimaryAdmin = u.email.toLowerCase() === 'tomascurado7@gmail.com';
                    return (
                      <tr key={u.id}>
                        <td className="py-3 px-4 font-mono text-[#4d5f7b] dark:text-[#8ea3bf]">#{u.id}</td>
                        <td className="py-3 px-4 font-bold">{u.name || '—'}</td>
                        <td className="py-3 px-4">{u.email}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                          {u.uid}
                        </td>
                        <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">
                          {new Date(u.createdAt).toLocaleDateString('pt-PT')}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isPrimaryAdmin ? (
                            <span className="text-[11px] font-bold text-[#246bfd]">Admin Principal</span>
                          ) : confirmKey === `del-user-${u.id}` ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => handleDeleteSqlUser(u.id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                              >
                                Confirmar
                              </button>
                              <button
                                onClick={() => setConfirmKey(null)}
                                className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/10 font-bold cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmKey(`del-user-${u.id}`)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: OPERAÇÕES (RECEÇÕES, TAREFAS, QUEBRAS & LIVRO-RAZÃO)           */}
      {/* ===================================================================== */}
      {activeTab === 'operations' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'deliveries', label: `Receções (${deliveries.length})` },
                { id: 'tasks', label: `Tarefas (${tasks.length})` },
                { id: 'waste', label: `Quebras (${wasteRecords.length})` },
                { id: 'ledger', label: `Livro-Razão (${stockLedger.length})` }
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                onClick={() => {
                  setOpsSubTab(sub.id);
                  setConfirmKey(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                  opsSubTab === sub.id
                    ? 'bg-[#121b2e] dark:bg-[#246bfd] text-white border-transparent'
                    : 'bg-white dark:bg-[#101b2f] text-[#4d5f7b] dark:text-[#8ea3bf] border-[#E7ECF3] dark:border-white/10 hover:border-[#246bfd]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {/* Deliveries Sub-table */}
          {opsSubTab === 'deliveries' && (
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-[11px] font-bold uppercase">
                    <th className="py-3 px-4">Guia</th>
                    <th className="py-3 px-4">Fornecedor</th>
                    <th className="py-3 px-4">Itens / Valor</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECF3] dark:divide-white/5 text-[#121b2e] dark:text-white tabular-nums">
                  {deliveries.map((del) => (
                    <tr key={del.id}>
                      <td className="py-3 px-4 font-mono font-bold">{del.guideNumber}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold">{del.supplier}</div>
                        <div className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">{del.date}</div>
                      </td>
                      <td className="py-3 px-4">
                        {del.itemsCount} itens · <strong>{del.totalAmount.toLocaleString('pt-PT')} MT</strong>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={del.status}
                          onChange={(e) =>
                            updateDelivery(del.id, { status: e.target.value as Delivery['status'] })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#F4F6FB] dark:bg-white/10 border border-[#E7ECF3] dark:border-white/10 text-xs font-bold"
                        >
                          <option value="agendada">Agendada</option>
                          <option value="em_conferencia">Em Conferência</option>
                          <option value="concluida">Concluída</option>
                          <option value="com_discrepancia">Com Discrepância</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {confirmKey === `del-del-${del.id}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={async () => {
                                await deleteDelivery(del.id);
                                setConfirmKey(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                            >
                              Apagar
                            </button>
                            <button
                              onClick={() => setConfirmKey(null)}
                              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/10 font-bold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {del.status !== 'concluida' && (
                              <button
                                onClick={() => confirmDelivery(del.id)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                              >
                                Confirmar
                              </button>
                            )}
                            <button
                              onClick={() => setConfirmKey(`del-del-${del.id}`)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Tasks Sub-table */}
          {opsSubTab === 'tasks' && (
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-[11px] font-bold uppercase">
                    <th className="py-3 px-4">Tarefa</th>
                    <th className="py-3 px-4">Responsável</th>
                    <th className="py-3 px-4">Urgência</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECF3] dark:divide-white/5 text-[#121b2e] dark:text-white">
                  {tasks.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 px-4">
                        <div className="font-bold">{t.title}</div>
                        <div className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">{t.timeSlot}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={t.assignee || 'Chef Rafael'}
                          onChange={(e) => updateTask(t.id, { assignee: e.target.value })}
                          className="px-2 py-1 rounded-lg bg-[#F4F6FB] dark:bg-white/10 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold"
                        >
                          {team.map((m) => (
                            <option key={m.id} value={m.name}>
                              {m.name}
                            </option>
                          ))}
                          <option value="Sistema ESTOKIO">Sistema ESTOKIO</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={t.urgency}
                          onChange={(e) =>
                            updateTask(t.id, { urgency: e.target.value as Task['urgency'] })
                          }
                          className="px-2 py-1 rounded-lg bg-[#F4F6FB] dark:bg-white/10 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold"
                        >
                          <option value="Alta">Alta</option>
                          <option value="Média">Média</option>
                          <option value="Baixa">Baixa</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={t.status}
                          onChange={(e) =>
                            updateTask(t.id, { status: e.target.value as Task['status'] })
                          }
                          className="px-2 py-1 rounded-lg bg-[#F4F6FB] dark:bg-white/10 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold"
                        >
                          <option value="pendente">Pendente</option>
                          <option value="em_curso">Em Curso</option>
                          <option value="concluida">Concluída</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {confirmKey === `del-task-${t.id}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={async () => {
                                await deleteTask(t.id);
                                setConfirmKey(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                            >
                              Apagar
                            </button>
                            <button
                              onClick={() => setConfirmKey(null)}
                              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/10 font-bold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmKey(`del-task-${t.id}`)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Waste Sub-table */}
          {opsSubTab === 'waste' && (
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden">
              <div className="p-4 border-b border-[#E7ECF3] dark:border-white/10 flex items-center justify-between text-xs tabular-nums">
                <span className="font-bold text-[#121b2e] dark:text-white">
                  Registos de Quebras &amp; Desperdício
                </span>
                <span className="font-extrabold text-rose-600 dark:text-rose-400">
                  Custo Total: {totalWasteCost.toLocaleString('pt-PT')} MT
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-[11px] font-bold uppercase">
                      <th className="py-3 px-4">Produto</th>
                      <th className="py-3 px-4">Quantidade</th>
                      <th className="py-3 px-4">Custo</th>
                      <th className="py-3 px-4">Motivo / Local</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7ECF3] dark:divide-white/5 text-[#121b2e] dark:text-white tabular-nums">
                    {wasteRecords.map((w) => (
                      <tr key={w.id}>
                        <td className="py-3 px-4 font-bold">{w.productName}</td>
                        <td className="py-3 px-4">
                          {w.quantity} {w.unit}
                        </td>
                        <td className="py-3 px-4 font-bold text-rose-600 dark:text-rose-400">
                          {w.cost.toLocaleString('pt-PT')} MT
                        </td>
                        <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">
                          {w.reason} · {w.location}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => revertWaste(w.id, w.productId, w.quantity)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F6FB] dark:bg-white/10 hover:bg-blue-50 text-xs font-bold cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Estornar</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Ledger Sub-table */}
          {opsSubTab === 'ledger' && (
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F4F6FB] dark:bg-white/5 border-b border-[#E7ECF3] dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-[11px] font-bold uppercase">
                    <th className="py-3 px-4">Data / Hora</th>
                    <th className="py-3 px-4">Produto</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Variação</th>
                    <th className="py-3 px-4">Operador</th>
                    <th className="py-3 px-4">Motivo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECF3] dark:divide-white/5 text-[#121b2e] dark:text-white tabular-nums">
                  {stockLedger.slice(0, 50).map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">
                        {new Date(entry.timestamp).toLocaleString('pt-PT')}
                      </td>
                      <td className="py-3 px-4 font-bold">{entry.productName}</td>
                      <td className="py-3 px-4 uppercase font-bold text-[11px]">{entry.type}</td>
                      <td
                        className={`py-3 px-4 font-bold ${
                          entry.amount > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : entry.amount < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : ''
                        }`}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount} {entry.unit}
                      </td>
                      <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">{entry.user}</td>
                      <td className="py-3 px-4 text-[#4d5f7b] dark:text-[#8ea3bf]">
                        {entry.reason || entry.title}
                      </td>
                    </tr>
                  ))}
                  {stockLedger.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#4d5f7b] dark:text-[#8ea3bf]">
                        Ainda sem movimentos registados no livro-razão.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 6: REGISTOS SQL (CONTACTOS, DOCUMENTOS & AGENDA)                  */}
      {/* ===================================================================== */}
      {activeTab === 'sql_records' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contacts */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Contact className="w-4 h-4 text-[#246bfd]" />
                <h3 className="text-sm font-bold text-[#121b2e] dark:text-white">
                  Contactos SQL ({sqlContacts.length})
                </h3>
              </div>
            </div>
            <div className="divide-y divide-[#E7ECF3] dark:divide-white/5">
              {sqlContacts.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#121b2e] dark:text-white truncate">{c.name}</p>
                    <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] truncate">
                      {c.email || c.phone || c.organization || '—'}
                    </p>
                  </div>
                  {confirmKey === `del-c-${c.id}` ? (
                    <button
                      onClick={() => handleDeleteSqlRecord('contacts', c.id)}
                      className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer shrink-0"
                    >
                      Apagar
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmKey(`del-c-${c.id}`)}
                      className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {sqlContacts.length === 0 && (
                <p className="py-6 text-center text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Sem contactos gravados no PostgreSQL.
                </p>
              )}
            </div>
          </div>

          {/* Documents */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#246bfd]" />
                <h3 className="text-sm font-bold text-[#121b2e] dark:text-white">
                  Documentos SQL ({sqlDocuments.length})
                </h3>
              </div>
            </div>
            <div className="divide-y divide-[#E7ECF3] dark:divide-white/5">
              {sqlDocuments.map((d) => (
                <div key={d.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#121b2e] dark:text-white truncate">{d.title}</p>
                    <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] truncate">
                      {d.type} · {new Date(d.createdAt).toLocaleDateString('pt-PT')}
                    </p>
                  </div>
                  {confirmKey === `del-d-${d.id}` ? (
                    <button
                      onClick={() => handleDeleteSqlRecord('documents', d.id)}
                      className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer shrink-0"
                    >
                      Apagar
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmKey(`del-d-${d.id}`)}
                      className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {sqlDocuments.length === 0 && (
                <p className="py-6 text-center text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Sem documentos gravados no PostgreSQL.
                </p>
              )}
            </div>
          </div>

          {/* Calendar Events */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#246bfd]" />
                <h3 className="text-sm font-bold text-[#121b2e] dark:text-white">
                  Agenda SQL ({sqlEvents.length})
                </h3>
              </div>
            </div>
            <div className="divide-y divide-[#E7ECF3] dark:divide-white/5">
              {sqlEvents.map((ev) => (
                <div key={ev.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#121b2e] dark:text-white truncate">{ev.title}</p>
                    <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] truncate">
                      {ev.eventType} · {ev.startTime}
                    </p>
                  </div>
                  {confirmKey === `del-ev-${ev.id}` ? (
                    <button
                      onClick={() => handleDeleteSqlRecord('calendar-events', ev.id)}
                      className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer shrink-0"
                    >
                      Apagar
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmKey(`del-ev-${ev.id}`)}
                      className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {sqlEvents.length === 0 && (
                <p className="py-6 text-center text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Sem eventos de agenda no PostgreSQL.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 7: RESTAURANTE & CONFIGURAÇÕES GLOBAIS                            */}
      {/* ===================================================================== */}
      {activeTab === 'system' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Restaurant Firestore Profile */}
          <form
            onSubmit={handleSaveRestaurant}
            className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                Unidade &amp; Conta do Restaurante (Firestore)
              </h2>
              <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                Informação principal persistida no documento da unidade em tempo real
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                  Nome do Restaurante
                </label>
                <input
                  type="text"
                  value={restaurantForm.name}
                  onChange={(e) => setRestaurantForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold text-[#121b2e] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Código da Unidade
                  </label>
                  <input
                    type="text"
                    value={restaurantForm.code}
                    onChange={(e) => setRestaurantForm((p) => ({ ...p, code: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-mono text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Plano Ativo
                  </label>
                  <select
                    value={restaurantForm.plan}
                    onChange={(e) => setRestaurantForm((p) => ({ ...p, plan: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold text-[#121b2e] dark:text-white"
                  >
                    <option value="Essencial">Essencial</option>
                    <option value="Pro">Pro</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                  Endereço Operacional
                </label>
                <input
                  type="text"
                  value={restaurantForm.address}
                  onChange={(e) => setRestaurantForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingRestaurant}
              className="w-full py-2.5 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingRestaurant ? 'A guardar no Firestore...' : 'Guardar Dados do Restaurante'}</span>
            </button>
          </form>

          {/* Global System Preferences */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                Parâmetros Globais do Sistema
              </h2>
              <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                Moeda, unidades, tolerância de desperdício e integrações ativas
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                  Moeda
                </label>
                <select
                  value={settings.currency}
                  onChange={(e) => {
                    const cur = e.target.value as 'MT' | 'USD' | 'EUR' | 'ZAR';
                    const symbols: Record<string, string> = {
                      MT: 'MT',
                      USD: '$',
                      EUR: '€',
                      ZAR: 'R'
                    };
                    updateSettings({ currency: cur, currencySymbol: symbols[cur] });
                    showToast(`Moeda alterada para ${cur}.`, 'success');
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-bold text-[#121b2e] dark:text-white"
                >
                  <option value="MT">Metical (MT)</option>
                  <option value="USD">Dólar (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                  <option value="ZAR">Rand (ZAR)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                  Unidades
                </label>
                <select
                  value={settings.unitSystem}
                  onChange={(e) => {
                    updateSettings({ unitSystem: e.target.value as 'metric' | 'imperial' });
                    showToast('Sistema de unidades atualizado.', 'success');
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-bold text-[#121b2e] dark:text-white"
                >
                  <option value="metric">Métrico (kg, l, un)</option>
                  <option value="imperial">Imperial (lb, oz)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                  Meta Desperdício (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="15"
                  value={settings.wasteToleranceTarget}
                  onChange={(e) =>
                    updateSettings({ wasteToleranceTarget: parseFloat(e.target.value) || 3.0 })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-bold text-[#121b2e] dark:text-white tabular-nums"
                />
              </div>
            </div>

            <div className="divide-y divide-[#E7ECF3] dark:divide-white/5 pt-2">
              {[
                {
                  label: 'Alertas de Stock Crítico',
                  desc: 'Notificações imediatas abaixo do nível mínimo',
                  value: stockAlertsEnabled,
                  onToggle: () => setStockAlertsEnabled(!stockAlertsEnabled)
                },
                {
                  label: 'Modo Escuro (Turno Noite)',
                  desc: 'Interface de alto contraste para serviço noturno',
                  value: darkMode,
                  onToggle: toggleDarkMode
                },
                {
                  label: 'Integração POS Central',
                  desc: 'Sincronização automática de consumo com caixa',
                  value: settings.integrations.posCentral,
                  onToggle: () => toggleIntegration('posCentral')
                },
                {
                  label: 'Alertas WhatsApp Gerência',
                  desc: 'Resumo de alertas críticos via WhatsApp',
                  value: settings.integrations.whatsappAlerts,
                  onToggle: () => toggleIntegration('whatsappAlerts')
                },
                {
                  label: 'Envio Contabilidade por Email',
                  desc: 'Exportação periódica para contabilidade',
                  value: settings.integrations.emailAccounting,
                  onToggle: () => toggleIntegration('emailAccounting')
                }
              ].map((row) => (
                <div key={row.label} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#121b2e] dark:text-white">{row.label}</p>
                    <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">{row.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={row.onToggle}
                    className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer shrink-0 ${
                      row.value ? 'bg-[#246bfd]' : 'bg-slate-200 dark:bg-white/15'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full bg-white shadow-xs absolute top-0.5 transition-all ${
                        row.value ? 'right-0.5' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PRODUCT CREATE / EDIT MODAL                                           */}
      {/* ===================================================================== */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061022]/75 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E7ECF3] dark:border-white/10 pb-3">
              <h3 className="text-base font-bold text-[#121b2e] dark:text-white">
                {editingProduct ? `Editar Produto: ${editingProduct.name}` : 'Criar Novo Produto'}
              </h3>
              <button
                onClick={() => setProductModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Nome *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={productForm.sku}
                    onChange={(e) => setProductForm((p) => ({ ...p, sku: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-mono text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Categoria
                  </label>
                  <select
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, category: e.target.value as ProductCategory }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold text-[#121b2e] dark:text-white"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Unidade
                  </label>
                  <select
                    value={productForm.unit}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, unit: e.target.value as ProductUnit }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold text-[#121b2e] dark:text-white"
                  >
                    {PRODUCT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Stock Atual
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={productForm.currentStock}
                    onChange={(e) => setProductForm((p) => ({ ...p, currentStock: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Stock Mínimo
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={productForm.minStock}
                    onChange={(e) => setProductForm((p) => ({ ...p, minStock: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Preço Unitário (MT)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={productForm.pricePerUnit}
                    onChange={(e) => setProductForm((p) => ({ ...p, pricePerUnit: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Localização
                  </label>
                  <select
                    value={productForm.location}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        location: e.target.value as 'Cozinha' | 'Bar' | 'Armazém'
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-semibold text-[#121b2e] dark:text-white"
                  >
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Marca
                  </label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={productForm.brand}
                    onChange={(e) => setProductForm((p) => ({ ...p, brand: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Tamanho / Peso
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 350 ml, 5 kg, 1 L"
                    value={productForm.sizeWeight}
                    onChange={(e) => setProductForm((p) => ({ ...p, sizeWeight: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Fornecedor
                  </label>
                  <input
                    type="text"
                    value={productForm.supplier}
                    onChange={(e) => setProductForm((p) => ({ ...p, supplier: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">
                    Validade (ex: 2026-11-30)
                  </label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={productForm.expiryDate}
                    onChange={(e) => setProductForm((p) => ({ ...p, expiryDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
              </div>

              <ProductImageSection
                compact
                imageUrl={productForm.imageUrl}
                imageSource={productForm.imageSource}
                imageIllustrative={productForm.imageIllustrative}
                onChangeImage={({ imageUrl: nextUrl, imageSource: nextSrc, imageIllustrative: nextIll }) =>
                  setProductForm((p) => ({
                    ...p,
                    imageUrl: nextUrl,
                    imageSource: nextSrc,
                    imageIllustrative: nextIll
                  }))
                }
                productContext={{
                  productName: productForm.name,
                  brand: productForm.brand,
                  category: productForm.category,
                  variant: productForm.variant,
                  sizeWeight: productForm.sizeWeight,
                  description: productForm.description,
                  productId: editingProduct?.id || productForm.sku
                }}
                onUpdateDetails={(details) =>
                  setProductForm((p) => ({
                    ...p,
                    brand: details.brand ?? p.brand,
                    variant: details.variant ?? p.variant,
                    sizeWeight: details.sizeWeight ?? p.sizeWeight,
                    description: details.description ?? p.description
                  }))
                }
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E7ECF3] dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#F4F6FB] dark:bg-white/10 text-xs font-bold text-[#4d5f7b] dark:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busyAction === 'save-product'}
                  className="px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'save-product' ? 'A guardar...' : 'Guardar Produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
