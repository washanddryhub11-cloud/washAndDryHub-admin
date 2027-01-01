import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  ClipboardList,
  IndianRupee,
  Wallet,
  Calendar,
  RefreshCw,
  LogOut,
  X
} from 'lucide-react';

// Import Types
import { Customer, RateCardItem, Order, Expense, Salary, DashboardData } from './types';

// Import Shared Common Components
import FileLockModal from './components/FileLockModal';

// Import Pages
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Customers from './pages/Customers';
import RateCard from './pages/RateCard';
import Expenses from './pages/Expenses';
import Salaries from './pages/Salaries';

import { AuthUser } from './auth';

const API_BASE = 'http://localhost:5000/api';

export default function App({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const isAdmin = user.role === 'admin';
  const [activeTab, setActiveTab] = useState<string>(isAdmin ? 'dashboard' : 'orders');
  
  // App state datasets
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dashYear, setDashYear] = useState<string>(String(new Date().getFullYear()));
  const [dashMonth, setDashMonth] = useState<string>('all');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rateCard, setRateCard] = useState<RateCardItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [salaries, setSalaries] = useState<Salary[]>([]);

  // Loading, Errors, and Modals
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fileLockError, setFileLockError] = useState<string | null>(null);

  // Filter/search states shared or passed down
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Editor Modal States
  const [customerModal, setCustomerModal] = useState<{ open: boolean; mode: 'create' | 'edit'; data: Customer | null }>({
    open: false,
    mode: 'create',
    data: null
  });
  const [customerFormError, setCustomerFormError] = useState<string | null>(null);
  const [rateModal, setRateModal] = useState<{ open: boolean; mode: 'create' | 'edit'; data: RateCardItem | null }>({
    open: false,
    mode: 'create',
    data: null
  });
  const [expenseModal, setExpenseModal] = useState<{ open: boolean; mode: 'create' | 'edit'; data: Expense | null }>({
    open: false,
    mode: 'create',
    data: null
  });
  const [salaryModal, setSalaryModal] = useState<{ open: boolean; mode: 'create' | 'edit'; data: Salary | null }>({
    open: false,
    mode: 'create',
    data: null
  });

  // Advanced Order placing modal visibility
  const [orderModalOpen, setOrderModalOpen] = useState<boolean>(false);

  // Selected Order for detail sidebar and printable receipt
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    setCustomerFormError(null);
  }, [customerModal.open]);

  const handleDashboardFilterChange = async (year: string, month: string) => {
    setDashYear(year);
    setDashMonth(month);
    try {
      const res = await fetch(`${API_BASE}/dashboard?year=${year}&month=${month}`);
      if (!res.ok) throw new Error('Failed to load dashboard data.');
      setDashboardData(await res.json());
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to load dashboard data.');
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    setError(null);
    setFileLockError(null);
    try {
      // Dashboard and salaries are admin-only; guests never request them
      const [dashRes, ordersRes, custRes, rateRes, expRes, salRes] = await Promise.all([
        isAdmin ? fetch(`${API_BASE}/dashboard?year=${dashYear}&month=${dashMonth}`) : null,
        fetch(`${API_BASE}/orders`),
        fetch(`${API_BASE}/customers`),
        fetch(`${API_BASE}/rate-card`),
        fetch(`${API_BASE}/expenses`),
        isAdmin ? fetch(`${API_BASE}/salaries`) : null
      ]);

      if (
        (dashRes && !dashRes.ok) ||
        !ordersRes.ok ||
        !custRes.ok ||
        !rateRes.ok ||
        !expRes.ok ||
        (salRes && !salRes.ok)
      ) {
        throw new Error('Some API endpoints failed to load. Please verify server status.');
      }

      const ords = await ordersRes.json();
      const custs = await custRes.json();
      const rates = await rateRes.json();
      const exps = await expRes.json();

      if (dashRes) setDashboardData(await dashRes.json());
      if (salRes) setSalaries(await salRes.json());
      setOrders(ords);
      setCustomers(custs);
      setRateCard(rates);
      setExpenses(exps);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Could not connect to localhost server API. Please ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (apiCallFn: () => Promise<Response>) => {
    setLoading(true);
    setError(null);
    setFileLockError(null);
    try {
      const res = await apiCallFn();
      if (!res.ok) {
        const errorData = await res.json();
        if (res.status === 409 && errorData.type === 'FILE_LOCK') {
          setFileLockError(errorData.error);
          return null;
        }
        throw new Error(errorData.error || 'Server error occurred');
      }
      return await res.json();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during operation.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // CUSTOMER ACTIONS
  // ==========================================
  const handleSaveCustomer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = Object.fromEntries(fd.entries());

    if (customerModal.mode === 'create') {
      const normalize = (p: unknown) => String(p ?? '').replace(/\D/g, '');
      const newPhone = normalize(payload.Phone);
      const existing = customers.find((c) => normalize(c.Phone) === newPhone);
      if (newPhone && existing) {
        setCustomerFormError(
          `Customer already exists with contact number ${existing.Phone}: ${existing.Name}.`
        );
        return;
      }
    }
    setCustomerFormError(null);

    let result;
    if (customerModal.mode === 'create') {
      result = await handleRequest(() =>
        fetch(`${API_BASE}/customers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
    } else if (customerModal.data) {
      result = await handleRequest(() =>
        fetch(`${API_BASE}/customers/${customerModal.data.Customer_ID}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
    }

    if (result) {
      setCustomerModal({ open: false, mode: 'create', data: null });
      await fetchAllData();
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    if (!confirm('Are you sure you want to delete this customer?')) return;
    const res = await handleRequest(() =>
      fetch(`${API_BASE}/customers/${id}`, { method: 'DELETE' })
    );
    if (res) await fetchAllData();
  };

  // ==========================================
  // RATE CARD ACTIONS
  // ==========================================
  const handleSaveRateItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: any = Object.fromEntries(fd.entries());
    payload.Price = parseFloat(payload.Price) || 0;

    let result;
    if (rateModal.mode === 'create') {
      result = await handleRequest(() =>
        fetch(`${API_BASE}/rate-card`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
    } else if (rateModal.data) {
      result = await handleRequest(() =>
        fetch(`${API_BASE}/rate-card/${rateModal.data.Item_ID}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
    }

    if (result) {
      setRateModal({ open: false, mode: 'create', data: null });
      await fetchAllData();
    }
  };

  const handleDeleteRateItem = async (id: string) => {
    if (!confirm('Are you sure you want to delete this rate card item?')) return;
    const res = await handleRequest(() =>
      fetch(`${API_BASE}/rate-card/${id}`, { method: 'DELETE' })
    );
    if (res) await fetchAllData();
  };

  // ==========================================
  // EXPENSE ACTIONS
  // ==========================================
  const handleSaveExpense = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: any = Object.fromEntries(fd.entries());
    payload.Amount = parseFloat(payload.Amount) || 0;

    let result;
    if (expenseModal.mode === 'create') {
      result = await handleRequest(() =>
        fetch(`${API_BASE}/expenses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
    } else if (expenseModal.data) {
      result = await handleRequest(() =>
        fetch(`${API_BASE}/expenses/${expenseModal.data.Expense_ID}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
    }

    if (result) {
      setExpenseModal({ open: false, mode: 'create', data: null });
      await fetchAllData();
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    const res = await handleRequest(() =>
      fetch(`${API_BASE}/expenses/${id}`, { method: 'DELETE' })
    );
    if (res) await fetchAllData();
  };

  // ==========================================
  // STAFF SALARIES ACTIONS
  // ==========================================
  const handleSaveSalary = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: any = Object.fromEntries(fd.entries());
    payload.Amount_Paid = parseFloat(payload.Amount_Paid) || 0;

    let result;
    if (salaryModal.mode === 'create') {
      result = await handleRequest(() =>
        fetch(`${API_BASE}/salaries`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
    } else if (salaryModal.data) {
      result = await handleRequest(() =>
        fetch(`${API_BASE}/salaries/${salaryModal.data.Salary_ID}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
      );
    }

    if (result) {
      setSalaryModal({ open: false, mode: 'create', data: null });
      await fetchAllData();
    }
  };

  const handleDeleteSalary = async (id: string) => {
    if (!confirm('Are you sure you want to delete this salary entry?')) return;
    const res = await handleRequest(() =>
      fetch(`${API_BASE}/salaries/${id}`, { method: 'DELETE' })
    );
    if (res) await fetchAllData();
  };

  // ==========================================
  // ORDER ACTIONS
  // ==========================================
  const handleUpdateOrderStatus = async (orderId: string, fields: Partial<Order>) => {
    const result = await handleRequest(() =>
      fetch(`${API_BASE}/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields)
      })
    );
    if (result) {
      await fetchAllData();
      if (selectedOrder && selectedOrder.Order_ID === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, ...fields } : null));
      }
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!confirm('Are you sure you want to delete this order? All item details will be wiped.')) return;
    const res = await handleRequest(() =>
      fetch(`${API_BASE}/orders/${id}`, { method: 'DELETE' })
    );
    if (res) {
      setSelectedOrder(null);
      await fetchAllData();
    }
  };

  const currency = (val: number) => `₹${(parseFloat(String(val)) || 0).toFixed(2)}`;

  // Calculate Subtotals & Discounts for Printable Invoice Layout
  const getSubtotalForPrint = () => {
    if (!selectedOrder || !selectedOrder.items) return 0;
    return selectedOrder.items.reduce((sum, item) => sum + item.Subtotal, 0);
  };
  const getDiscountAmtForPrint = () => {
    if (!selectedOrder) return 0;
    const sub = getSubtotalForPrint();
    const value = selectedOrder.Discount || 0;
    if (selectedOrder.Discount_Type === 'amount') return Math.min(value, sub);
    return (sub * value) / 100;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-800">
      {/* 1. FILE LOCK MODAL (Shared Common Component) */}
      <FileLockModal
        error={fileLockError}
        onClose={() => setFileLockError(null)}
        onRetry={() => {
          setFileLockError(null);
          fetchAllData();
        }}
      />

      {/* 2. HEADER BAR */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40 print:hidden">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="Wash And Dry Hub logo" className="h-11 w-11" />
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight">Wash And Dry Hub</h1>
            <p className="text-xs text-gray-500 font-medium">Premium Laundry Services | Admin Portal</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {loading && (
            <div className="flex items-center gap-2 text-blue-600 text-sm font-semibold bg-blue-50 px-3 py-1.5 rounded-full border border-blue-100">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Saving to Excel...</span>
            </div>
          )}
          <button
            onClick={fetchAllData}
            title="Refresh Excel workbook data"
            className="p-2 bg-gray-100 rounded-lg hover:bg-gray-200 border border-gray-200 transition"
          >
            <RefreshCw className={`h-5 w-5 text-gray-600 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <div className="text-right">
            <span className="block text-sm font-bold text-gray-800">{isAdmin ? 'Administrator' : 'Guest'}</span>
            <span className="block text-xs text-green-600 font-bold flex items-center justify-end gap-1">
              <span className="h-2 w-2 bg-green-500 rounded-full inline-block animate-pulse"></span>
              Local Server Active
            </span>
          </div>
          <button
            onClick={onLogout}
            title="Sign out"
            className="p-2 bg-gray-100 rounded-lg hover:bg-gray-200 border border-gray-200 transition"
          >
            <LogOut className="h-5 w-5 text-gray-600" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 print:block">
        {/* 3. SIDEBAR NAVIGATION */}
        <aside className="w-64 bg-white border-r border-gray-200 py-6 px-4 flex flex-col gap-1.5 shrink-0 print:hidden">
          <p className="text-xs font-bold text-gray-400 uppercase px-3 mb-2 tracking-wider">Management</p>

          {isAdmin && (
            <button
              onClick={() => {
                setActiveTab('dashboard');
                setSearchTerm('');
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition ${
                activeTab === 'dashboard'
                  ? 'bg-blue-50 text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard</span>
            </button>
          )}

          <button
            onClick={() => {
              setActiveTab('orders');
              setSearchTerm('');
            }}
            className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-bold transition ${
              activeTab === 'orders'
                ? 'bg-blue-50 text-blue-700 shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <span className="flex items-center gap-3">
              <ShoppingCart className="h-4 w-4" />
              <span>Customer Orders</span>
            </span>
            {orders.filter((o) => o.Status !== 'Delivered' && o.Status !== 'Cancelled').length > 0 && (
              <span className="bg-red-500 text-white text-xxs px-2 py-0.5 rounded-full font-bold">
                {orders.filter((o) => o.Status !== 'Delivered' && o.Status !== 'Cancelled').length}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab('customers');
              setSearchTerm('');
            }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition ${
              activeTab === 'customers'
                ? 'bg-blue-50 text-blue-700 shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Customers List</span>
          </button>

          <p className="text-xs font-bold text-gray-400 uppercase px-3 mt-6 mb-2 tracking-wider">
            Operational Config
          </p>

          <button
            onClick={() => {
              setActiveTab('rate-card');
              setSearchTerm('');
            }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition ${
              activeTab === 'rate-card'
                ? 'bg-blue-50 text-blue-700 shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>Rate Card (Pricing)</span>
          </button>

          <p className="text-xs font-bold text-gray-400 uppercase px-3 mt-6 mb-2 tracking-wider">Finances</p>

          <button
            onClick={() => {
              setActiveTab('expenses');
              setSearchTerm('');
            }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition ${
              activeTab === 'expenses'
                ? 'bg-blue-50 text-blue-700 shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <IndianRupee className="h-4 w-4" />
            <span>Shop Expenses</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => {
                setActiveTab('salaries');
                setSearchTerm('');
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold transition ${
                activeTab === 'salaries'
                  ? 'bg-blue-50 text-blue-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Wallet className="h-4 w-4" />
              <span>Staff Salaries</span>
            </button>
          )}

          <div className="mt-auto border-t border-gray-100 pt-6 px-3">
            <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-800 border border-blue-100">
              <span className="font-bold block mb-1">Backup Safeguard</span>
              <span>
                Every write action saves backups in the{' '}
                <code className="bg-blue-100 px-1 py-0.2 rounded font-mono">/backups</code> directory.
              </span>
            </div>
          </div>
        </aside>

        {/* 4. MAIN PAGES CONTAINER */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl print:p-0">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-r shadow-sm flex items-start gap-3">
              <div className="text-red-500 shrink-0 mt-0.5 font-bold">⚠️</div>
              <div>
                <h3 className="font-bold text-red-800">Connection/API Error</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          )}

          {isAdmin && activeTab === 'dashboard' && (
            <Dashboard
              dashboardData={dashboardData}
              setActiveTab={setActiveTab}
              currency={currency}
              selectedYear={dashYear}
              selectedMonth={dashMonth}
              onFilterChange={handleDashboardFilterChange}
            />
          )}

          {activeTab === 'orders' && (
            <Orders
              orders={orders}
              customers={customers}
              rateCard={rateCard}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              selectedOrder={selectedOrder}
              setSelectedOrder={setSelectedOrder}
              handleDeleteOrder={handleDeleteOrder}
              handleUpdateOrderStatus={handleUpdateOrderStatus}
              orderModalOpen={orderModalOpen}
              setOrderModalOpen={setOrderModalOpen}
              handleRequest={handleRequest}
              fetchAllData={fetchAllData}
              currency={currency}
            />
          )}

          {activeTab === 'customers' && (
            <Customers
              customers={customers}
              orders={orders}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              setCustomerModal={setCustomerModal}
              handleDeleteCustomer={handleDeleteCustomer}
            />
          )}

          {activeTab === 'rate-card' && (
            <RateCard
              rateCard={rateCard}
              setRateModal={setRateModal}
              handleDeleteRateItem={handleDeleteRateItem}
              currency={currency}
            />
          )}

          {activeTab === 'expenses' && (
            <Expenses
              expenses={expenses}
              setExpenseModal={setExpenseModal}
              handleDeleteExpense={handleDeleteExpense}
              currency={currency}
            />
          )}

          {isAdmin && activeTab === 'salaries' && (
            <Salaries
              salaries={salaries}
              setSalaryModal={setSalaryModal}
              handleDeleteSalary={handleDeleteSalary}
              currency={currency}
            />
          )}
        </main>
      </div>

      {/* ==========================================
          5. DYNAMIC MODALS FOR CRUD ACTIONS
          ========================================== */}

      {/* Customer Modal */}
      {customerModal.open && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCustomer}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 flex flex-col gap-4 border border-gray-100"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-gray-900">
                {customerModal.mode === 'create' ? 'Add Customer' : 'Edit Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setCustomerModal({ open: false, mode: 'create', data: null })}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Full Name</label>
              <input
                name="Name"
                defaultValue={customerModal.data?.Name || ''}
                required
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Phone Number</label>
              <input
                name="Phone"
                defaultValue={customerModal.data?.Phone || ''}
                required
                onChange={() => setCustomerFormError(null)}
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {customerFormError && (
                <p className="mt-1 text-xs font-semibold text-red-600">{customerFormError}</p>
              )}
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Home Address</label>
              <textarea
                name="Address"
                defaultValue={customerModal.data?.Address || ''}
                rows={2}
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">
                Care & Detergent Preferences
              </label>
              <input
                name="Care_Preferences"
                defaultValue={customerModal.data?.Care_Preferences || ''}
                placeholder="e.g. Mild soap, no softener, delicate wash"
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => setCustomerModal({ open: false, mode: 'create', data: null })}
                className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold transition shadow-sm"
              >
                Save to Excel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rate Card Modal */}
      {rateModal.open && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveRateItem}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 flex flex-col gap-4 border border-gray-100"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-gray-900">
                {rateModal.mode === 'create' ? 'Add Pricing Catalog Item' : 'Edit Pricing Item'}
              </h3>
              <button
                type="button"
                onClick={() => setRateModal({ open: false, mode: 'create', data: null })}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Pricing Category</label>
              <select
                name="Category"
                defaultValue={rateModal.data?.Category || 'Laundry KG'}
                required
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Laundry KG">Laundry KG</option>
                <option value="Dry Cleaning">Dry Cleaning</option>
                <option value="Steam Iron">Steam Iron</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Item Category</label>
              <select
                name="Item_Category"
                defaultValue={rateModal.data?.Item_Category || 'Men'}
                required
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Men">Men</option>
                <option value="Women">Women</option>
                <option value="Household Item">Household Item</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Service/Item Name</label>
              <input
                name="Item_Name"
                defaultValue={rateModal.data?.Item_Name || ''}
                required
                placeholder="e.g. Silk Dress, Cotton T-Shirt, Bed Sheet"
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Pricing Unit</label>
                <select
                  name="Unit"
                  defaultValue={rateModal.data?.Unit || 'Piece'}
                  required
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="Piece">Piece</option>
                  <option value="Kg">Kg</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Unit Price (₹)</label>
                <input
                  name="Price"
                  type="number"
                  step="0.01"
                  defaultValue={rateModal.data?.Price || ''}
                  required
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => setRateModal({ open: false, mode: 'create', data: null })}
                className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold transition shadow-sm"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Expense Modal */}
      {expenseModal.open && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveExpense}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 flex flex-col gap-4 border border-gray-100"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-gray-900">
                {expenseModal.mode === 'create' ? 'Log New Expense' : 'Edit Expense'}
              </h3>
              <button
                type="button"
                onClick={() => setExpenseModal({ open: false, mode: 'create', data: null })}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Date</label>
                <input
                  name="Date"
                  type="date"
                  defaultValue={expenseModal.data?.Date || new Date().toISOString().split('T')[0]}
                  required
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Category</label>
                <select
                  name="Category"
                  defaultValue={expenseModal.data?.Category || 'Detergent'}
                  required
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="Detergent">Detergent</option>
                  <option value="Electricity">Electricity</option>
                  <option value="Rent">Rent</option>
                  <option value="Packaging">Packaging</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Amount Spent (₹)</label>
              <input
                name="Amount"
                type="number"
                step="0.01"
                defaultValue={expenseModal.data?.Amount || ''}
                required
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Expense Notes</label>
              <textarea
                name="Notes"
                defaultValue={expenseModal.data?.Notes || ''}
                placeholder="e.g. Premium bulk starch purchase"
                rows={3}
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => setExpenseModal({ open: false, mode: 'create', data: null })}
                className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold transition shadow-sm"
              >
                Log Expense
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Salaries Modal */}
      {salaryModal.open && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSalary}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 flex flex-col gap-4 border border-gray-100"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-gray-900">
                {salaryModal.mode === 'create' ? 'Record Salary Payment' : 'Edit Salary Ledger'}
              </h3>
              <button
                type="button"
                onClick={() => setSalaryModal({ open: false, mode: 'create', data: null })}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Salary Month</label>
                <input
                  name="Month"
                  type="month"
                  defaultValue={salaryModal.data?.Month || new Date().toISOString().substring(0, 7)}
                  required
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Payment Date</label>
                <input
                  name="Payment_Date"
                  type="date"
                  defaultValue={salaryModal.data?.Payment_Date || new Date().toISOString().split('T')[0]}
                  required
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Employee Name</label>
              <input
                name="Employee_Name"
                defaultValue={salaryModal.data?.Employee_Name || ''}
                required
                className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Staff Role</label>
                <input
                  name="Role"
                  defaultValue={salaryModal.data?.Role || ''}
                  placeholder="e.g. Ironer, Driver"
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Salary Paid (₹)</label>
                <input
                  name="Amount_Paid"
                  type="number"
                  step="0.01"
                  defaultValue={salaryModal.data?.Amount_Paid || ''}
                  required
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => setSalaryModal({ open: false, mode: 'create', data: null })}
                className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold transition shadow-sm"
              >
                Record Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==========================================
          6. FULL RE-DESIGNED PRINT RECEIPT TEMPLATE (Optimized for Media Print)
          ========================================== */}
      {selectedOrder && (
        <div id="print-area" className="hidden print:block p-6 max-w-sm mx-auto bg-white font-mono text-black">
          {/* Shop Header */}
          <div className="text-center border-b border-dashed border-gray-400 pb-4">
            <h1 className="text-lg font-black tracking-widest uppercase">Wash And Dry Hub</h1>
            <p className="text-xs font-bold mt-1">Premium Laundry Services</p>
            <p className="text-xxs mt-0.5">Contact: +91-9168309439</p>
          </div>

          {/* Metadata */}
          <div className="py-4 border-b border-dashed border-gray-400 text-xs flex flex-col gap-1.5 font-bold">
            <div className="flex justify-between">
              <span>INVOICE NO:</span>
              <span>{selectedOrder.Order_ID}</span>
            </div>
            <div className="flex justify-between">
              <span>DATE:</span>
              <span>{selectedOrder.Order_Date}</span>
            </div>
            <div className="flex justify-between">
              <span>DELIVERY:</span>
              <span>{selectedOrder.Delivery_Date || 'Pending...'}</span>
            </div>
            <div className="flex justify-between">
              <span>STATUS:</span>
              <span>{selectedOrder.Status}</span>
            </div>
          </div>

          {/* Customer */}
          <div className="py-4 border-b border-dashed border-gray-400 text-xs font-bold">
            <span className="block underline uppercase tracking-wider mb-1">CUSTOMER INFO</span>
            <p>{selectedOrder.customer?.Name}</p>
            <p>{selectedOrder.customer?.Phone}</p>
            {selectedOrder.customer?.Address && <p className="truncate text-xxs">{selectedOrder.customer?.Address}</p>}
            {selectedOrder.customer?.Care_Preferences && (
              <p className="text-xxs bg-gray-100 p-1 border mt-1 font-sans italic">
                ★ Preference: {selectedOrder.customer?.Care_Preferences}
              </p>
            )}
          </div>

          {/* Items List */}
          <div className="py-4 border-b border-dashed border-gray-400 text-xs font-bold">
            <div className="flex justify-between underline mb-2">
              <span>ITEM DESCRIPTION</span>
              <span>PRICE</span>
            </div>
            <div className="flex flex-col gap-2">
              {selectedOrder.items?.map((item, i) => (
                <div key={i} className="text-xs font-semibold">
                  <div className="flex justify-between font-bold">
                    <span>{item.Item_Name} ({item.Category})</span>
                    <span>{currency(item.Subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-xxs text-gray-500 font-bold">
                    <span>{item.Qty_Or_Weight} × {currency(item.Rate)}</span>
                    {item.Stain_Notes && <span className="text-red-600">[{item.Stain_Notes}]</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary Totals with Discount display support */}
          <div className="py-4 text-xs font-bold flex flex-col gap-1.5 border-b border-dashed border-gray-400">
            <div className="flex justify-between text-xxs text-gray-500">
              <span>CART SUBTOTAL:</span>
              <span>{currency(getSubtotalForPrint())}</span>
            </div>
            {selectedOrder.Discount && selectedOrder.Discount > 0 ? (
              <div className="flex justify-between text-xxs text-red-600">
                <span>
                  DISCOUNT ({selectedOrder.Discount_Type === 'amount' ? 'FLAT' : `${selectedOrder.Discount}%`}):
                </span>
                <span>-{currency(getDiscountAmtForPrint())}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-sm font-black pt-1">
              <span>TOTAL NET BILL:</span>
              <span>{currency(selectedOrder.Total_Amount)}</span>
            </div>
            {selectedOrder.Advance && selectedOrder.Advance > 0 ? (
              <>
                <div className="flex justify-between text-xxs">
                  <span>ADVANCE PAID:</span>
                  <span>-{currency(selectedOrder.Advance)}</span>
                </div>
                <div className="flex justify-between text-xs font-black">
                  <span>BALANCE DUE:</span>
                  <span>
                    {currency(
                      selectedOrder.Payment_Status === 'Paid' ? 0 : selectedOrder.Total_Amount - selectedOrder.Advance
                    )}
                  </span>
                </div>
              </>
            ) : null}
          </div>

          <div className="py-4 text-xs font-bold flex flex-col gap-1">
            <div className="flex justify-between text-xxs">
              <span>PAYMENT MODE:</span>
              <span>{selectedOrder.Payment_Mode || '-'}</span>
            </div>
            <div className="flex justify-between text-xxs">
              <span>PAYMENT STATUS:</span>
              <span className="underline">{selectedOrder.Payment_Status}</span>
            </div>
          </div>

          {/* Footer Receipt Note */}
          <div className="text-center border-t border-dashed border-gray-400 pt-4 mt-4 text-xxs font-bold">
            <p className="uppercase tracking-widest">THANK YOU FOR YOUR ORDER!</p>
            <p className="mt-1 leading-normal">Please bring this receipt for collection. Double-check all items upon pickup.</p>
            <p className="mt-4 text-gray-400 text-xxxs italic">Generated by Wash And Dry Hub | Premium Laundry Services</p>
          </div>
        </div>
      )}
    </div>
  );
}
