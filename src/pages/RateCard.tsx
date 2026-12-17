import React from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { RateCardItem } from '../types';

interface RateCardProps {
  rateCard: RateCardItem[];
  setRateModal: (state: { open: boolean; mode: 'create' | 'edit'; data: RateCardItem | null }) => void;
  handleDeleteRateItem: (id: string) => void;
  currency: (val: number) => string;
}

export default function RateCard({
  rateCard,
  setRateModal,
  handleDeleteRateItem,
  currency
}: RateCardProps) {
  return (
    <div className="flex flex-col gap-6 print:hidden animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-gray-900">Laundry Rate Card (Pricing)</h2>
          <p className="text-sm text-gray-500">
            Set standard prices per Kg or Piece. Used as catalog options when placing orders.
          </p>
        </div>
        <button
          onClick={() => setRateModal({ open: true, mode: 'create', data: null })}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition flex items-center justify-center gap-2 shadow-sm"
        >
          <Plus className="h-4 w-4" /> Add Rate Card Item
        </button>
      </div>

      {/* Rate Card Table grouped by Category */}
      {['Laundry KG', 'Dry Cleaning', 'Steam Iron', 'Other'].map((category) => {
        const items = rateCard.filter((item) => item.Category === category);
        return (
          <div
            key={category}
            className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden mb-2"
          >
            <div className="bg-gray-50 border-b border-gray-200 py-3.5 px-5 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
                <span className="h-2.5 w-2.5 bg-blue-600 rounded-full inline-block"></span>
                {category} pricing
              </h3>
              <span className="text-xxs bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full uppercase">
                {items.length} services
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-xs font-medium">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider bg-gray-50/50">
                    <th className="py-2.5 px-5">Item ID</th>
                    <th className="py-2.5 px-5">Item Name</th>
                    <th className="py-2.5 px-5">Item Category</th>
                    <th className="py-2.5 px-5">Pricing Unit</th>
                    <th className="py-2.5 px-5">Unit Price</th>
                    <th className="py-2.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-gray-700">
                  {items.map((item) => (
                    <tr key={item.Item_ID} className="hover:bg-gray-50/50">
                      <td className="py-3 px-5 font-bold text-gray-400">{item.Item_ID}</td>
                      <td className="py-3 px-5 font-bold text-gray-900 text-sm">{item.Item_Name}</td>
                      <td className="py-3 px-5 font-semibold text-gray-500">{item.Item_Category || '-'}</td>
                      <td className="py-3 px-5 font-semibold text-gray-500">{item.Unit}</td>
                      <td className="py-3 px-5 font-bold text-sm text-blue-600">
                        {currency(item.Price)}
                      </td>
                      <td className="py-3 px-5 text-right flex items-center justify-end gap-2">
                        <button
                          onClick={() => setRateModal({ open: true, mode: 'edit', data: item })}
                          className="p-1 text-gray-400 hover:text-blue-600 transition"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteRateItem(item.Item_ID)}
                          className="p-1 text-gray-400 hover:text-red-600 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-6 text-gray-400 italic">
                        No services under this category.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
