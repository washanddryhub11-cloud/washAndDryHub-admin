import React, { useState } from 'react';
import { Plus, TrendingDown, Edit2, Trash2 } from 'lucide-react';
import { Expense } from '../types';
import Pagination from '../components/Pagination';

interface ExpensesProps {
  expenses: Expense[];
  setExpenseModal: (state: { open: boolean; mode: 'create' | 'edit'; data: Expense | null }) => void;
  handleDeleteExpense: (id: string) => void;
  currency: (val: number) => string;
}

export default function Expenses({
  expenses,
  setExpenseModal,
  handleDeleteExpense,
  currency
}: ExpensesProps) {
  const totalExpensesSum = expenses.reduce((sum, e) => sum + parseFloat(String(e.Amount || 0)), 0);

  const PAGE_SIZE = 10;
  const [page, setPage] = useState<number>(1);
  const totalPages = Math.max(1, Math.ceil(expenses.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedExpenses = expenses.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6 print:hidden animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-gray-900">Shop Expenses</h2>
          <p className="text-sm text-gray-500">
            Log detergents, utilities, rents, and other laundry overheads directly into Excel.
          </p>
        </div>
        <button
          onClick={() => setExpenseModal({ open: true, mode: 'create', data: null })}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition flex items-center justify-center gap-2 shadow-sm"
        >
          <Plus className="h-4 w-4" /> Add Expense
        </button>
      </div>

      {/* Expense Total Sum Display */}
      <div className="bg-red-50 border border-red-100 rounded-xl p-5 flex items-center justify-between shadow-sm max-w-md">
        <div className="flex items-center gap-3">
          <div className="bg-red-500 text-white p-2.5 rounded-lg">
            <TrendingDown className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-red-600 uppercase tracking-wider">
              Total Recorded Expenses
            </h4>
            <span className="text-2xl font-black text-red-800">
              {currency(totalExpensesSum)}
            </span>
          </div>
        </div>
        <span className="text-xxs bg-red-100 text-red-700 font-bold px-3 py-1 rounded-full">
          {expenses.length} records
        </span>
      </div>

      {/* Expenses table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs font-medium">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-400 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Expense ID</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Notes</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {pagedExpenses.map((exp) => (
                <tr key={exp.Expense_ID} className="hover:bg-gray-50">
                  <td className="py-3.5 px-4 font-bold text-gray-400">{exp.Expense_ID}</td>
                  <td className="py-3.5 px-4 font-semibold text-gray-600">{exp.Date}</td>
                  <td className="py-3.5 px-4">
                    <span className="bg-red-50 text-red-800 border border-red-100 px-2.5 py-0.5 rounded-full text-xxs font-bold">
                      {exp.Category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-gray-500 max-w-sm truncate">{exp.Notes || 'None'}</td>
                  <td className="py-3.5 px-4 font-black text-sm text-red-600">
                    {currency(exp.Amount)}
                  </td>
                  <td className="py-3.5 px-4 text-right flex items-center justify-end gap-2.5">
                    <button
                      onClick={() => setExpenseModal({ open: true, mode: 'edit', data: exp })}
                      className="p-1 text-gray-400 hover:text-blue-600 transition"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteExpense(exp.Expense_ID)}
                      className="p-1 text-gray-400 hover:text-red-600 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {expenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-gray-400 font-bold">
                    No recorded expenses logged.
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
