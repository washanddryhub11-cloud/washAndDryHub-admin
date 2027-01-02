import React, { useState } from 'react';
import {
  Search,
  Plus,
  Filter,
  ShoppingCart,
  Printer,
  Trash2,
  Phone,
  MapPin,
  X,
  Calendar,
  Users,
  Check,
  Edit2
} from 'lucide-react';
import { Order, Customer, RateCardItem } from '../types';

interface OrdersProps {
  orders: Order[];
  customers: Customer[];
  rateCard: RateCardItem[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  statusFilter: string;
  setStatusFilter: (filter: string) => void;
  selectedOrder: Order | null;
  setSelectedOrder: (order: Order | null) => void;
  handleDeleteOrder: (id: string) => void;
  handleUpdateOrderStatus: (orderId: string, fields: Partial<Order>) => Promise<void>;
  
  // Dialog state controls passed down from App
  orderModalOpen: boolean;
  setOrderModalOpen: (open: boolean) => void;
  
  // Custom API request handler to communicate with App
  handleRequest: (fn: () => Promise<Response>) => Promise<any>;
  fetchAllData: () => Promise<void>;
  currency: (val: number) => string;
}

export default function Orders({
  orders,
  customers,
  rateCard,
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  selectedOrder,
  setSelectedOrder,
  handleDeleteOrder,
  handleUpdateOrderStatus,
  orderModalOpen,
  setOrderModalOpen,
  handleRequest,
  fetchAllData,
  currency
}: OrdersProps) {
  
  const ITEM_CATEGORY_OPTIONS = ['Men', 'Women', 'Household Item'];
  const PRICING_CATEGORY_OPTIONS = ['Laundry KG', 'Dry Cleaning', 'Steam Iron', 'Other'];

  // Advanced state for Order placer form
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [orderItemsInput, setOrderItemsInput] = useState<Array<{
    Category: string;
    Item_Name: string;
    Rate: number;
    Qty_Or_Weight: number;
    Subtotal: number;
    Stain_Notes: string;
  }>>([]);
  const [orderPaymentMode, setOrderPaymentMode] = useState<string>('Cash');
  const [orderPaymentStatus, setOrderPaymentStatus] = useState<string>('Unpaid');
  const [orderDeliveryDate, setOrderDeliveryDate] = useState<string>('');
  const [orderStatus, setOrderStatus] = useState<string>('Received');
  const [orderDateFilter, setOrderDateFilter] = useState<string>('');
  const [createdDateFilter, setCreatedDateFilter] = useState<string>('');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('percent');
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);

  // Edit vs Create Modal State
  const [orderModalMode, setOrderModalMode] = useState<'create' | 'edit'>('create');
  const [editingOrderId, setEditingOrderId] = useState<string>('');

  const openCreateModal = () => {
    resetDraft();
    setOrderModalMode('create');
    setEditingOrderId('');
    setSelectedCustomerId('');
    setOrderItemsInput([]);
    setOrderPaymentMode('Cash');
    setOrderPaymentStatus('Unpaid');
    setOrderDeliveryDate('');
    setOrderStatus('Received');
    setDiscountValue(0);
    setDiscountType('percent');
    setAdvanceAmount(0);
    setOrderModalOpen(true);
  };

  const openEditModal = (order: Order) => {
    resetDraft();
    setOrderModalMode('edit');
    setEditingOrderId(order.Order_ID);
    setSelectedCustomerId(order.Customer_ID);
    
    if (order.items) {
      setOrderItemsInput(
        order.items.map((it) => ({
          Category: it.Category,
          Item_Name: it.Item_Name,
          Rate: it.Rate,
          Qty_Or_Weight: it.Qty_Or_Weight,
          Subtotal: it.Subtotal,
          Stain_Notes: it.Stain_Notes || ''
        }))
      );
    } else {
      setOrderItemsInput([]);
    }
    
    setOrderPaymentMode(order.Payment_Mode || 'Cash');
    setOrderPaymentStatus(order.Payment_Status || 'Unpaid');
    setOrderDeliveryDate(order.Delivery_Date || '');
    setOrderStatus(order.Status || 'Received');
    setDiscountValue(order.Discount || 0);
    setDiscountType(order.Discount_Type === 'amount' ? 'amount' : 'percent');
    setAdvanceAmount(order.Advance || 0);
    setOrderModalOpen(true);
  };

  // Quick register customer inline form toggler
  const [quickAddCustOpen, setQuickAddCustOpen] = useState<boolean>(false);
  const [quickCustForm, setQuickCustForm] = useState({
    Name: '',
    Phone: '',
    Address: '',
    Care_Preferences: ''
  });

  // Calculate order counts for selected customer (CRM Loyalty)
  const getSelectedCustomerOrderCount = () => {
    if (!selectedCustomerId) return 0;
    return orders.filter((o) => o.Customer_ID === selectedCustomerId).length;
  };

  const getCustomerName = (id: string) => {
    return customers.find(c => c.Customer_ID === id)?.Name || 'Customer';
  };

  // Add Item to booking list
  // "Add Item" draft row: Item Category -> Pricing Category -> Item Name
  const [draftOpen, setDraftOpen] = useState<boolean>(false);
  const [draftItemCategory, setDraftItemCategory] = useState<string>('');
  const [draftPricingCategory, setDraftPricingCategory] = useState<string>('');
  const [draftItemId, setDraftItemId] = useState<string>('');

  const draftItemOptions = rateCard.filter(
    (r) => r.Item_Category === draftItemCategory && r.Category === draftPricingCategory
  );

  const resetDraft = () => {
    setDraftOpen(false);
    setDraftItemCategory('');
    setDraftPricingCategory('');
    setDraftItemId('');
  };

  const handleSaveDraftItem = () => {
    const selected = rateCard.find((r) => r.Item_ID === draftItemId);
    if (!selected) return;
    addOrderItemInput(selected);
    resetDraft();
  };

  const addOrderItemInput = (item: RateCardItem) => {
    setOrderItemsInput([
      ...orderItemsInput,
      {
        Category: item.Category,
        Item_Name: item.Item_Name,
        Rate: item.Price,
        Qty_Or_Weight: 1,
        Subtotal: item.Price,
        Stain_Notes: ''
      }
    ]);
  };

  // Remove Item
  const removeOrderItemInput = (idx: number) => {
    const copy = [...orderItemsInput];
    copy.splice(idx, 1);
    setOrderItemsInput(copy);
  };

  // Update Weight / Price / Note
  const updateOrderItemInput = (idx: number, field: string, value: string) => {
    const copy = [...orderItemsInput];
    const item = copy[idx];
    if (field === 'Qty_Or_Weight') {
      const qty = parseFloat(value) || 0;
      item.Qty_Or_Weight = qty;
      item.Subtotal = qty * item.Rate;
    } else if (field === 'Rate') {
      const rate = parseFloat(value) || 0;
      item.Rate = rate;
      item.Subtotal = item.Qty_Or_Weight * rate;
    } else if (field === 'Stain_Notes') {
      item.Stain_Notes = value;
    }
    setOrderItemsInput(copy);
  };

  // Calculate Cart metrics
  const cartSubtotal = orderItemsInput.reduce((sum, item) => sum + item.Subtotal, 0);
  const discountAmount =
    discountType === 'percent' ? (cartSubtotal * discountValue) / 100 : Math.min(discountValue, cartSubtotal);
  const cartTotal = cartSubtotal - discountAmount;

  // Save Quick Customer to Excel
  const handleSaveQuickCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCustForm.Name || !quickCustForm.Phone) {
      alert('Name and Phone are required to register a customer.');
      return;
    }

    const API_BASE = 'http://localhost:5000/api';
    const result = await handleRequest(() =>
      fetch(`${API_BASE}/customers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quickCustForm)
      })
    );

    if (result) {
      // Refresh local list, set customer in select, close form
      await fetchAllData();
      setSelectedCustomerId(result.Customer_ID);
      setQuickAddCustOpen(false);
      setQuickCustForm({ Name: '', Phone: '', Address: '', Care_Preferences: '' });
    }
  };

  // Book complete Order
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      alert('Please select a customer.');
      return;
    }
    if (orderItemsInput.length === 0) {
      alert('Please add at least one laundry item.');
      return;
    }

    const API_BASE = 'http://localhost:5000/api';
    const payload = {
      Customer_ID: selectedCustomerId,
      ...(orderModalMode === 'create' && { Order_Date: new Date().toISOString().split('T')[0] }),
      Delivery_Date: orderDeliveryDate,
      Status: orderStatus,
      Total_Amount: cartTotal,
      Payment_Mode: orderPaymentStatus === 'Paid' ? orderPaymentMode : '',
      Payment_Status: orderPaymentStatus,
      Discount: discountValue,
      Discount_Type: discountType,
      Advance: Math.min(advanceAmount, cartTotal),
      items: orderItemsInput
    };

    const result = await handleRequest(() => {
      if (orderModalMode === 'create') {
        return fetch(`${API_BASE}/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        return fetch(`${API_BASE}/orders/${editingOrderId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
    });

    if (result) {
      setOrderModalOpen(false);
      setSelectedCustomerId('');
      setOrderItemsInput([]);
      setOrderDeliveryDate('');
      setDiscountValue(0);
      setDiscountType('percent');
      setAdvanceAmount(0);
      setEditingOrderId('');
      setSelectedOrder(null); // Deselect or clear focus to refresh detail
      await fetchAllData();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Order_Date is stored as a UTC date (toISOString); Delivery_Date is a user-picked local date
  const todayUtc = new Date().toISOString().split('T')[0];
  const now = new Date();
  const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const filteredOrders = orders.filter((order) => {
    const matchSearch =
      order.Order_ID.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.customer && order.customer.Name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchStatus = statusFilter === 'All' || order.Status === statusFilter;
    const matchDate = !orderDateFilter || order.Delivery_Date?.slice(0, 10) === orderDateFilter;
    const matchCreated = !createdDateFilter || order.Order_Date?.slice(0, 10) === createdDateFilter;
    return matchSearch && matchStatus && matchDate && matchCreated;
  });

  const addedTodayCount = orders.filter((o) => o.Order_Date?.slice(0, 10) === todayUtc).length;
  const deliverTodayCount = orders.filter((o) => o.Delivery_Date?.slice(0, 10) === todayLocal).length;

  const formatDMY = (d?: string) => {
    if (!d) return 'N/A';
    const [y, m, day] = d.slice(0, 10).split('-');
    return y && m && day ? `${day}-${m}-${y}` : d;
  };

  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState<number>(1);
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, orderDateFilter, createdDateFilter]);
  const newestFirst = [...filteredOrders].reverse();
  const totalPages = Math.max(1, Math.ceil(newestFirst.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedOrders = newestFirst.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6 print:hidden animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900">Customer Orders</h2>
          <p className="text-sm text-gray-500">
            Record and track statuses of laundry & dry cleaning bills directly to Excel.
          </p>
        </div>
        <button
          onClick={() => {
            if (customers.length === 0) {
              alert('Please register a Customer first in the Customers List tab before booking an order.');
              return;
            }
            openCreateModal();
          }}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition flex items-center justify-center gap-2 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" /> Book New Order
        </button>
      </div>

      {/* Filters Header */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </span>
          <input
            type="text"
            placeholder="Search Order ID, Customer Name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 w-full md:w-auto">
          <label className="flex items-center gap-2 text-xs font-bold text-gray-500 shrink-0">
            Order Placed Date:
            <input
              type="date"
              aria-label="Filter by order placed date"
              value={createdDateFilter}
              onChange={(e) => setCreatedDateFilter(e.target.value)}
              className="border border-gray-200 rounded-lg py-1.5 px-3 text-sm font-normal text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-gray-500 shrink-0">
            Delivery Date:
            <input
              type="date"
              aria-label="Filter by delivery date"
              value={orderDateFilter}
              onChange={(e) => setOrderDateFilter(e.target.value)}
              className="border border-gray-200 rounded-lg py-1.5 px-3 text-sm font-normal text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </label>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400 shrink-0" />
            <span className="text-xs font-bold text-gray-500 shrink-0">Filter Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-lg py-1.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="All">All Statuses</option>
              <option value="Received">Received</option>
              <option value="Processing">Processing</option>
              <option value="Ready">Ready</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <span className="text-xs font-bold text-gray-600 whitespace-nowrap">
            {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('All');
              setOrderDateFilter('');
              setCreatedDateFilter('');
            }}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-bold text-gray-700 bg-white hover:bg-gray-100 transition flex items-center gap-1 whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" /> Clear Filters
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 bg-blue-50 border border-blue-100 text-blue-800 rounded-lg px-4 py-2.5 text-sm font-bold">
          <button
            type="button"
            onClick={() => {
              setCreatedDateFilter(todayUtc);
              setOrderDateFilter('');
            }}
            title="Show orders added today"
            className="underline hover:text-blue-950"
          >
            {addedTodayCount}
          </button>{' '}
          {addedTodayCount === 1 ? 'order was' : 'orders were'} added today.
        </div>
        <div className="flex-1 bg-amber-50 border border-amber-100 text-amber-800 rounded-lg px-4 py-2.5 text-sm font-bold">
          <button
            type="button"
            onClick={() => {
              setOrderDateFilter(todayLocal);
              setCreatedDateFilter('');
            }}
            title="Show orders due for delivery today"
            className="underline hover:text-amber-950"
          >
            {deliverTodayCount}
          </button>{' '}
          {deliverTodayCount === 1 ? 'order is' : 'orders are'} due for delivery today.
        </div>
      </div>

      {/* Orders grid layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_22rem] gap-6 items-start">
        {/* LHS Table */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden min-w-0">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs font-medium">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-400 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Delivery Date</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pagedOrders
                  .map((order) => (
                    <tr
                      key={order.Order_ID}
                      onClick={() => setSelectedOrder(order)}
                      className={`cursor-pointer transition hover:bg-gray-50 ${
                        selectedOrder && selectedOrder.Order_ID === order.Order_ID
                          ? 'bg-blue-50/70 hover:bg-blue-50'
                          : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-blue-600 text-sm whitespace-nowrap">
                        <span>{order.Order_ID}</span>
                        {order.Last_Updated && (
                          <span className="block text-[10px] text-indigo-600 font-bold mt-0.5" title={`Updated: ${order.Last_Updated}`}>
                            ✎ {order.Last_Updated.split(',')[1] || order.Last_Updated}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="block font-bold text-gray-800 text-sm">
                          {order.customer?.Name || 'Unknown'}
                        </span>
                        <span className="block text-xxs text-gray-400 font-bold">
                          {order.customer?.Phone || ''}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-gray-600 whitespace-nowrap">{formatDMY(order.Delivery_Date)}</td>
                      <td className="py-3 px-4 font-bold text-sm text-gray-900">
                        {currency(order.Total_Amount)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xxs font-bold ${
                            order.Status === 'Received'
                              ? 'bg-blue-100 text-blue-800'
                              : order.Status === 'Processing'
                              ? 'bg-yellow-100 text-yellow-800'
                              : order.Status === 'Ready'
                              ? 'bg-purple-100 text-purple-800'
                              : order.Status === 'Delivered'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {order.Status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xxs font-bold ${
                            order.Payment_Status === 'Paid'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {order.Payment_Status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(order)}
                          title="Edit order details & items"
                          className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 border border-transparent rounded transition"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteOrder(order.Order_ID)}
                          disabled={order.Payment_Status === 'Paid'}
                          title={
                            order.Payment_Status === 'Paid'
                              ? 'Paid orders cannot be deleted'
                              : 'Delete order'
                          }
                          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 border border-transparent rounded transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-gray-500 disabled:hover:bg-transparent"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-gray-400 font-bold">
                      No orders booked. Create your first order to get started!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {newestFirst.length > PAGE_SIZE && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-xs font-bold text-gray-600">
              <span>
                Page {safePage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage(safePage - 1)}
                  disabled={safePage <= 1}
                  className="px-3 py-1.5 border border-gray-200 rounded-lg bg-white hover:bg-gray-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(safePage + 1)}
                  disabled={safePage >= totalPages}
                  className="px-3 py-1.5 border border-gray-200 rounded-lg bg-white hover:bg-gray-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RHS Detail View */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 flex flex-col gap-5 sticky top-24">
          {selectedOrder ? (
            <>
              {/* Header */}
              <div className="flex items-start justify-between border-b border-gray-100 pb-4">
                <div>
                  <span className="text-xxs font-bold text-gray-400 uppercase tracking-widest">
                    Selected Invoice
                  </span>
                  <h3 className="text-lg font-black text-blue-600">{selectedOrder.Order_ID}</h3>
                  <span className="text-xs text-gray-500 font-semibold block mt-0.5">
                    Booked: {selectedOrder.Order_Date}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={handlePrint}
                    className="p-2 text-blue-600 hover:bg-blue-50 border border-blue-100 rounded-lg transition font-bold text-xs flex items-center gap-1.5"
                  >
                    <Printer className="h-4 w-4" /> Print
                  </button>
                </div>
              </div>

              {/* Audit last updated display banner */}
              {selectedOrder.Last_Updated ? (
                <div className="text-xxs text-indigo-700 font-extrabold bg-indigo-50 border border-indigo-100 p-2 rounded-lg text-center flex items-center justify-center gap-1.5 animate-pulse">
                  <Calendar className="h-3 w-3" />
                  <span>Last Edited: {selectedOrder.Last_Updated}</span>
                </div>
              ) : null}

              {/* Customer details */}
              <div>
                <span className="text-xxs font-bold text-gray-400 uppercase tracking-wider">
                  Customer Details
                </span>
                <div className="mt-1 bg-gray-50 border border-gray-100 rounded-lg p-3">
                  <p className="font-bold text-sm text-gray-800">{selectedOrder.customer?.Name}</p>
                  <p className="text-xs text-gray-500 font-semibold mt-1 flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {selectedOrder.customer?.Phone}
                  </p>
                  {selectedOrder.customer?.Address && (
                    <p className="text-xs text-gray-500 font-semibold mt-1 flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {selectedOrder.customer?.Address}
                    </p>
                  )}
                  {selectedOrder.customer?.Care_Preferences && (
                    <p className="text-xs text-indigo-600 font-bold mt-2 bg-indigo-50 border border-indigo-100 px-2 py-1 rounded">
                      ★ Care Pref: {selectedOrder.customer?.Care_Preferences}
                    </p>
                  )}
                </div>
              </div>

              {/* Items */}
              <div>
                <span className="text-xxs font-bold text-gray-400 uppercase tracking-wider block mb-1">
                  Bill Items ({selectedOrder.items?.length || 0})
                </span>
                <div className="max-h-48 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-100">
                  {selectedOrder.items?.map((item, i) => (
                    <div key={i} className="p-2.5 text-xs hover:bg-gray-50">
                      <div className="flex justify-between font-bold text-gray-800">
                        <span>
                          {item.Item_Name} ({item.Category})
                        </span>
                        <span>{currency(item.Subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-xxs text-gray-400 font-bold mt-0.5">
                        <span>
                          {item.Qty_Or_Weight} × {currency(item.Rate)}
                        </span>
                        {item.Stain_Notes && (
                          <span className="text-red-500">Note: {item.Stain_Notes}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedOrder.Advance && selectedOrder.Advance > 0 ? (
                <div className="bg-amber-50 border border-amber-100 p-2.5 rounded-lg text-xs text-amber-800 font-semibold flex justify-between">
                  <span>Advance received:</span>
                  <span>{currency(selectedOrder.Advance)}</span>
                </div>
              ) : null}

              {/* Discount displaying in invoice details */}
              {selectedOrder.Discount && selectedOrder.Discount > 0 ? (
                <div className="bg-green-50 border border-green-100 p-2.5 rounded-lg text-xs text-green-800 font-semibold flex justify-between">
                  <span>Applied loyalty discount:</span>
                  <span>
                    {selectedOrder.Discount_Type === 'amount'
                      ? `${currency(selectedOrder.Discount)} OFF`
                      : `${selectedOrder.Discount}% OFF`}
                  </span>
                </div>
              ) : null}

              {/* Total Summary Price */}
              <div className="border-t border-b border-gray-100 py-3 flex justify-between items-center">
                <span className="font-bold text-sm text-gray-600">Total Invoice Amount:</span>
                <span className="text-lg font-black text-gray-900">
                  {currency(selectedOrder.Total_Amount)}
                </span>
              </div>

              {/* Controls - replaced with read-only badge indicators */}
              <div className="grid grid-cols-2 gap-3 bg-gray-50 border border-gray-100 p-3.5 rounded-lg text-xs font-bold text-gray-700">
                <div>
                  <span className="text-xxs font-bold text-gray-400 uppercase block mb-1">Order Status</span>
                  <span className={`inline-block px-2.5 py-1 rounded-full font-bold text-xs ${
                    selectedOrder.Status === 'Received' ? 'bg-blue-100 text-blue-800' :
                    selectedOrder.Status === 'Processing' ? 'bg-yellow-100 text-yellow-800' :
                    selectedOrder.Status === 'Ready' ? 'bg-purple-100 text-purple-800' :
                    selectedOrder.Status === 'Delivered' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>{selectedOrder.Status}</span>
                </div>
                <div>
                  <span className="text-xxs font-bold text-gray-400 uppercase block mb-1">Payment Status</span>
                  <span className={`inline-block px-2.5 py-1 rounded-full font-bold text-xs ${
                    selectedOrder.Payment_Status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>{selectedOrder.Payment_Status}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400 text-center">
              <ShoppingCart className="h-12 w-12 text-gray-300 stroke-1 mb-2" />
              <p className="text-sm font-bold">No Order Selected</p>
              <p className="text-xs max-w-xs mt-1 leading-normal">
                Click any order row on the left to see full details, change order/payment status, and print receipts.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ==========================================
          DYNAMIC BOOK ORDER OVERLAY MODAL
          ========================================== */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-gray-100 animate-scale-up">
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-gray-900">
                  {orderModalMode === 'create' ? 'Book New Customer Order' : 'Edit Customer Order'}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {orderModalMode === 'create'
                    ? 'Select an existing customer or quick-register a new one using the plus icon.'
                    : `Modifying Order: ${editingOrderId}`}
                </p>
              </div>
              <button onClick={() => setOrderModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* LHS: Customers and Details config */}
              <div className="flex flex-col gap-4">
                
                {/* Selector with Quick Add inline trigger */}
                <div className="border-b pb-4">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-gray-500 uppercase block">
                      Customer Profile
                    </label>
                    <button
                      type="button"
                      onClick={() => setQuickAddCustOpen(!quickAddCustOpen)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" /> Quick Create
                    </button>
                  </div>

                  {/* Quick register form inline drawer */}
                  {quickAddCustOpen ? (
                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-3.5 mb-3 flex flex-col gap-3">
                      <div className="flex items-center justify-between border-b border-blue-200 pb-1.5">
                        <span className="text-xs font-bold text-blue-800 flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" /> Quick Register Customer
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuickAddCustOpen(false)}
                          className="text-blue-500 hover:text-blue-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Name"
                          value={quickCustForm.Name}
                          onChange={(e) => setQuickCustForm({ ...quickCustForm, Name: e.target.value })}
                          className="border border-blue-200 rounded p-1.5 text-xs bg-white focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Phone"
                          value={quickCustForm.Phone}
                          onChange={(e) => setQuickCustForm({ ...quickCustForm, Phone: e.target.value })}
                          className="border border-blue-200 rounded p-1.5 text-xs bg-white focus:outline-none"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Home Address"
                        value={quickCustForm.Address}
                        onChange={(e) => setQuickCustForm({ ...quickCustForm, Address: e.target.value })}
                        className="border border-blue-200 rounded p-1.5 text-xs bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Care/Allergy Preferences"
                        value={quickCustForm.Care_Preferences}
                        onChange={(e) => setQuickCustForm({ ...quickCustForm, Care_Preferences: e.target.value })}
                        className="border border-blue-200 rounded p-1.5 text-xs bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveQuickCustomer}
                        className="bg-blue-600 text-white text-xs font-bold py-1.5 rounded hover:bg-blue-700 transition shadow-sm"
                      >
                        Register and Auto-Select Customer
                      </button>
                    </div>
                  ) : null}

                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    required
                    className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.map((c) => (
                      <option key={c.Customer_ID} value={c.Customer_ID}>
                        {c.Name} ({c.Phone})
                      </option>
                    ))}
                  </select>
                </div>

                {/* CRM Display how many orders selected customer has placed */}
                {selectedCustomerId && (
                  <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 text-xs text-indigo-800">
                    <span className="font-extrabold block mb-1">
                      ★ CRM Loyalty Profile ({getCustomerName(selectedCustomerId)}):
                    </span>
                    <p className="font-bold text-indigo-700">
                      Orders placed by this customer previously:{' '}
                      <span className="bg-indigo-200 px-2 py-0.5 rounded-full font-black text-xs text-indigo-900">
                        {getSelectedCustomerOrderCount()} order{getSelectedCustomerOrderCount() !== 1 ? 's' : ''}
                      </span>
                    </p>
                    {customers.find((c) => c.Customer_ID === selectedCustomerId)?.Care_Preferences && (
                      <p className="mt-2 text-xxs text-gray-500 italic">
                        Preference note: {customers.find((c) => c.Customer_ID === selectedCustomerId)?.Care_Preferences}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase block mb-1">
                      Delivery Target Date
                    </label>
                    <input
                      type="date"
                      value={orderDeliveryDate}
                      onChange={(e) => setOrderDeliveryDate(e.target.value)}
                      required
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase block mb-1">
                      Initial Status
                    </label>
                    <select
                      value={orderStatus}
                      onChange={(e) => setOrderStatus(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="Received">Received</option>
                      <option value="Processing">Processing</option>
                      <option value="Ready">Ready</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {orderPaymentStatus === 'Paid' && (
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase block mb-1">
                        Payment Method
                      </label>
                      <select
                        value={orderPaymentMode}
                        onChange={(e) => setOrderPaymentMode(e.target.value)}
                        className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase block mb-1">
                      Payment Status
                    </label>
                    <select
                      value={orderPaymentStatus}
                      onChange={(e) => setOrderPaymentStatus(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="Unpaid">Unpaid</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>
                </div>

                {/* DISCOUNT option complete order */}
                <div className="bg-green-50 border border-green-100 p-3 rounded-lg flex flex-col gap-1.5 mt-2">
                  <label className="text-xs font-bold text-green-800 uppercase block">
                    Loyalty/Bundle Discount ({discountType === 'percent' ? '%' : '₹'})
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex rounded overflow-hidden border border-green-200 text-xs font-black shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountType('percent');
                          setDiscountValue(Math.min(100, discountValue));
                        }}
                        className={`px-2.5 py-1 ${discountType === 'percent' ? 'bg-green-600 text-white' : 'bg-white text-green-700'}`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDiscountType('amount');
                          setDiscountValue(Math.min(cartSubtotal, discountValue));
                        }}
                        className={`px-2.5 py-1 ${discountType === 'amount' ? 'bg-green-600 text-white' : 'bg-white text-green-700'}`}
                      >
                        ₹
                      </button>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max={discountType === 'percent' ? 100 : cartSubtotal}
                      step={discountType === 'percent' ? 1 : 0.01}
                      value={discountValue}
                      onChange={(e) => {
                        const raw = discountType === 'percent' ? parseInt(e.target.value) : parseFloat(e.target.value);
                        const max = discountType === 'percent' ? 100 : cartSubtotal;
                        setDiscountValue(Math.min(max, Math.max(0, raw || 0)));
                      }}
                      className="w-24 border border-green-200 rounded p-1 px-2 font-black text-center text-sm focus:ring-1 focus:ring-green-400 bg-white"
                    />
                    <span className="text-xs text-green-700 font-semibold">
                      {discountType === 'percent'
                        ? `Deduct ${discountValue}% from complete billing total`
                        : `Deduct ${currency(discountValue)} from complete billing total`}
                    </span>
                  </div>
                </div>

                {/* ADVANCE paid at booking */}
                <div className="bg-amber-50 border border-amber-100 p-3 rounded-lg flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-amber-800 uppercase block">Advance (₹)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max={cartTotal}
                      step="0.01"
                      value={advanceAmount}
                      onChange={(e) =>
                        setAdvanceAmount(Math.min(cartTotal, Math.max(0, parseFloat(e.target.value) || 0)))
                      }
                      className="w-32 border border-amber-200 rounded p-1 px-2 font-black text-center text-sm focus:ring-1 focus:ring-amber-400 bg-white"
                    />
                    <span className="text-xs text-amber-700 font-semibold">
                      Balance due: {currency(Math.max(0, cartTotal - advanceAmount))}
                    </span>
                  </div>
                </div>

              </div>

              {/* RHS Catalog items chooser & shopping cart */}
              <div className="flex flex-col gap-4 max-h-[50vh] md:max-h-full">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase block">Order Items</label>
                    {!draftOpen && (
                      <button
                        type="button"
                        onClick={() => setDraftOpen(true)}
                        className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Item
                      </button>
                    )}
                  </div>

                  {draftOpen && (
                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 flex flex-col gap-2">
                      <div>
                        <label className="text-[10px] text-gray-500 font-bold uppercase block mb-0.5">
                          Item Category
                        </label>
                        <select
                          value={draftItemCategory}
                          onChange={(e) => {
                            setDraftItemCategory(e.target.value);
                            setDraftItemId('');
                          }}
                          className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">-- Select Item Category --</option>
                          {ITEM_CATEGORY_OPTIONS.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 font-bold uppercase block mb-0.5">
                          Pricing Category
                        </label>
                        <select
                          value={draftPricingCategory}
                          onChange={(e) => {
                            setDraftPricingCategory(e.target.value);
                            setDraftItemId('');
                          }}
                          className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">-- Select Pricing Category --</option>
                          {PRICING_CATEGORY_OPTIONS.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 font-bold uppercase block mb-0.5">
                          Item Name
                        </label>
                        <select
                          value={draftItemId}
                          onChange={(e) => setDraftItemId(e.target.value)}
                          disabled={!draftItemCategory || !draftPricingCategory}
                          className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-400"
                        >
                          <option value="">
                            {draftItemCategory && draftPricingCategory && draftItemOptions.length === 0
                              ? '-- No items found --'
                              : '-- Select Item Name --'}
                          </option>
                          {draftItemOptions.map((item) => (
                            <option key={item.Item_ID} value={item.Item_ID}>
                              {item.Item_Name} ({currency(item.Price)}/{item.Unit})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex justify-end gap-2 mt-1">
                        <button
                          type="button"
                          onClick={resetDraft}
                          className="px-3 py-1.5 border rounded-lg text-xs font-bold text-gray-700 bg-white hover:bg-gray-100 transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveDraftItem}
                          disabled={!draftItemId}
                          className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Booking list */}
                <div className="flex-1 flex flex-col min-h-0">
                  <label className="text-xs font-bold text-gray-500 uppercase block mb-1">
                    Selected Order Items ({orderItemsInput.length})
                  </label>
                  <div className="flex-1 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-48 md:max-h-64">
                    {orderItemsInput.map((item, idx) => (
                      <div key={idx} className="p-3 text-xs flex flex-col gap-2 bg-white">
                        <div className="flex justify-between items-center font-bold">
                          <span className="text-gray-800 text-xxs truncate max-w-[180px]">
                            {item.Item_Name} ({item.Category})
                          </span>
                          <button
                            type="button"
                            onClick={() => removeOrderItemInput(idx)}
                            className="text-gray-400 hover:text-red-600 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] text-gray-400 font-bold block mb-0.5">
                              Qty / Weight
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              value={item.Qty_Or_Weight}
                              onChange={(e) => updateOrderItemInput(idx, 'Qty_Or_Weight', e.target.value)}
                              className="w-full border rounded p-1 text-center font-bold text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-gray-400 font-bold block mb-0.5">
                              Rate (₹)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={item.Rate}
                              onChange={(e) => updateOrderItemInput(idx, 'Rate', e.target.value)}
                              className="w-full border rounded p-1 text-center font-bold text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-gray-400 font-bold block mb-0.5">
                              Subtotal
                            </label>
                            <div className="w-full text-center border bg-gray-50 rounded p-1 font-black text-xs text-blue-700">
                              {currency(item.Subtotal)}
                            </div>
                          </div>
                        </div>

                        <div>
                          <input
                            type="text"
                            placeholder="Stain / Special Care Notes"
                            value={item.Stain_Notes}
                            onChange={(e) => updateOrderItemInput(idx, 'Stain_Notes', e.target.value)}
                            className="w-full border rounded p-1 px-2 text-xxs focus:outline-none focus:ring-1 focus:ring-blue-500 italic text-red-600 font-bold"
                          />
                        </div>
                      </div>
                    ))}
                    {orderItemsInput.length === 0 && (
                      <div className="text-center py-8 text-gray-400 font-bold italic bg-gray-50">
                        No items added. Click "Add Item" above to add items to this order.
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>

            {/* Price Calculations displaying Discount deductions */}
            <div className="p-5 border-t bg-gray-50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-6">
                <div className="flex flex-col text-xs text-gray-400 font-semibold">
                  <span>Gross: {currency(cartSubtotal)}</span>
                  {discountValue > 0 ? (
                    <span className="text-red-500">
                      Discount ({discountType === 'percent' ? `${discountValue}%` : 'Flat'}): -{currency(discountAmount)}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-col border-l pl-6">
                  <span className="text-xxs font-bold text-gray-400 uppercase tracking-wider">
                    Net Bill Total
                  </span>
                  <span className="text-xl font-black text-blue-700">{currency(cartTotal)}</span>
                </div>
                {advanceAmount > 0 ? (
                  <div className="flex flex-col border-l pl-6">
                    <span className="text-xxs font-bold text-gray-400 uppercase tracking-wider">
                      Balance Due
                    </span>
                    <span className="text-xl font-black text-red-600">
                      {currency(Math.max(0, cartTotal - advanceAmount))}
                    </span>
                  </div>
                ) : null}
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(false)}
                  className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-100 text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold transition shadow-sm"
                >
                  Save Bill & Back Up Excel
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
export type { OrdersProps };
