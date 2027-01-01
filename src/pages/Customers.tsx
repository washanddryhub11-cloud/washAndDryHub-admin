import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Trash2, Phone, MapPin, ShoppingBag } from 'lucide-react';
import { Customer, Order } from '../types';
import Pagination from '../components/Pagination';

interface CustomersProps {
  customers: Customer[];
  orders: Order[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  setCustomerModal: (state: { open: boolean; mode: 'create' | 'edit'; data: Customer | null }) => void;
  handleDeleteCustomer: (id: string) => void;
}

export default function Customers({
  customers,
  orders,
  searchTerm,
  setSearchTerm,
  setCustomerModal,
  handleDeleteCustomer
}: CustomersProps) {
  
  // Helper to count orders for a specific customer
  const getOrderCount = (customerId: string) => {
    return orders.filter((o) => o.Customer_ID === customerId).length;
  };

  const PAGE_SIZE = 10;
  const [page, setPage] = useState<number>(1);
  useEffect(() => {
    setPage(1);
  }, [searchTerm]);
  const filteredCustomers = customers.filter(
    (c) =>
      c.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.Phone.includes(searchTerm)
  );
  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedCustomers = filteredCustomers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6 print:hidden animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-gray-900">Customers Directory</h2>
          <p className="text-sm text-gray-500">
            Track care preferences, addresses, and customer loyalty. IDs are generated sequentially in Excel.
          </p>
        </div>
        <button
          onClick={() => setCustomerModal({ open: true, mode: 'create', data: null })}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition flex items-center justify-center gap-2 shadow-sm"
        >
          <Plus className="h-4 w-4" /> Add Customer
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="relative max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </span>
          <input
            type="text"
            placeholder="Search Customer Name, Phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
          />
        </div>
      </div>

      {/* Customers Table with Orders Placed calculation */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs font-medium">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-400 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Customer ID</th>
                <th className="py-3.5 px-4">Name</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Address</th>
                <th className="py-3.5 px-4 text-center">Orders Placed</th>
                <th className="py-3.5 px-4">Care Preferences</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {pagedCustomers
                .map((cust) => {
                  const orderCount = getOrderCount(cust.Customer_ID);
                  return (
                    <tr key={cust.Customer_ID} className="hover:bg-gray-50">
                      <td className="py-3.5 px-4 font-bold text-gray-900">{cust.Customer_ID}</td>
                      <td className="py-3.5 px-4 font-bold text-gray-900 text-sm">{cust.Name}</td>
                      <td className="py-3.5 px-4 font-semibold text-gray-600">{cust.Phone}</td>
                      <td className="py-3.5 px-4 text-gray-500 max-w-xs truncate">{cust.Address || 'N/A'}</td>
                      
                      {/* Customer Order Counter CRM feature */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold ${
                          orderCount > 0 
                            ? 'bg-blue-50 text-blue-700 border border-blue-100' 
                            : 'bg-gray-50 text-gray-400'
                        }`}>
                          <ShoppingBag className="h-3 w-3 shrink-0" />
                          <span>{orderCount} order{orderCount !== 1 ? 's' : ''}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {cust.Care_Preferences ? (
                          <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full text-xxs font-bold">
                            {cust.Care_Preferences}
                          </span>
                        ) : (
                          <span className="text-gray-400 italic">None</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right flex items-center justify-end gap-2.5">
                        <button
                          onClick={() => setCustomerModal({ open: true, mode: 'edit', data: cust })}
                          className="p-1 text-gray-500 hover:text-blue-600 transition"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCustomer(cust.Customer_ID)}
                          className="p-1 text-gray-500 hover:text-red-600 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400 font-bold">
                    No customers registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
}
export type { CustomersProps };
