import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { RateCardItem } from '../types';
import Pagination from '../components/Pagination';

interface RateCardProps {
  rateCard: RateCardItem[];
  setRateModal: (state: { open: boolean; mode: 'create' | 'edit'; data: RateCardItem | null }) => void;
  handleDeleteRateItem: (id: string) => void;
  currency: (val: number) => string;
}

interface CategorySectionProps {
  category: string;
  items: RateCardItem[];
  setRateModal: RateCardProps['setRateModal'];
  handleDeleteRateItem: RateCardProps['handleDeleteRateItem'];
  currency: RateCardProps['currency'];
}

const PAGE_SIZE = 10;

function CategorySection({
  category,
  items,
  setRateModal,
  handleDeleteRateItem,
  currency
}: CategorySectionProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  useEffect(() => {
    setPage(1);
  }, [searchTerm]);

  const term = searchTerm.toLowerCase();
  const filteredItems = items.filter(
    (item) =>
      item.Item_ID.toLowerCase().includes(term) ||
      item.Item_Name.toLowerCase().includes(term) ||
      (item.Item_Category || '').toLowerCase().includes(term) ||
      (item.Unit || '').toLowerCase().includes(term)
  );
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden mb-2">
      <div className="bg-gray-50 border-b border-gray-200 py-3.5 px-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
          <span className="h-2.5 w-2.5 bg-blue-600 rounded-full inline-block"></span>
          {category} pricing
        </h3>
        <div className="flex items-center gap-3">
          <div className="relative w-56">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-3.5 w-3.5 text-gray-400" />
            </span>
            <input
              type="text"
              placeholder={`Search ${category}...`}
              aria-label={`Search ${category} pricing`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 w-full border border-gray-200 rounded-lg text-xs font-normal focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <span className="text-xxs bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full uppercase">
            {items.length} services
          </span>
        </div>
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
            {pagedItems.map((item) => (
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
            {filteredItems.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-6 text-gray-400 italic">
                  {items.length === 0
                    ? 'No services under this category.'
                    : 'No services match your search.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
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
      {['Laundry KG', 'Dry Cleaning', 'Steam Iron', 'Other'].map((category) => (
        <CategorySection
          key={category}
          category={category}
          items={rateCard.filter((item) => item.Category === category)}
          setRateModal={setRateModal}
          handleDeleteRateItem={handleDeleteRateItem}
          currency={currency}
        />
      ))}
    </div>
  );
}
