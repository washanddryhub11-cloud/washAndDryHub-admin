import React, { useState } from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { Salary } from '../types';
import Pagination from '../components/Pagination';

interface SalariesProps {
  salaries: Salary[];
  setSalaryModal: (state: { open: boolean; mode: 'create' | 'edit'; data: Salary | null }) => void;
  handleDeleteSalary: (id: string) => void;
  currency: (val: number) => string;
}

export default function Salaries({
  salaries,
  setSalaryModal,
  handleDeleteSalary,
  currency
}: SalariesProps) {
  const PAGE_SIZE = 10;
  const [page, setPage] = useState<number>(1);
  const totalPages = Math.max(1, Math.ceil(salaries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedSalaries = salaries.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6 print:hidden animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-gray-900">Staff Salaries Ledger</h2>
          <p className="text-sm text-gray-500">
            Log monthly manager, ironer, and rider salaries directly to Excel.
          </p>
        </div>
        <button
          onClick={() => setSalaryModal({ open: true, mode: 'create', data: null })}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition flex items-center justify-center gap-2 shadow-sm"
        >
          <Plus className="h-4 w-4" /> Record Salary Payment
        </button>
      </div>

      {/* Staff salaries ledger table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs font-medium">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-400 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Payment ID</th>
                <th className="py-3.5 px-4">Salary Month</th>
                <th className="py-3.5 px-4">Employee Name</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Paid Date</th>
                <th className="py-3.5 px-4">Amount Paid</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {pagedSalaries.map((sal) => (
                <tr key={sal.Salary_ID} className="hover:bg-gray-50">
                  <td className="py-3.5 px-4 font-bold text-gray-400">{sal.Salary_ID}</td>
                  <td className="py-3.5 px-4 font-bold text-gray-800 text-sm">{sal.Month}</td>
                  <td className="py-3.5 px-4 font-bold text-gray-900">{sal.Employee_Name}</td>
                  <td className="py-3.5 px-4 font-semibold text-gray-500">{sal.Role || 'N/A'}</td>
                  <td className="py-3.5 px-4 text-gray-500">{sal.Payment_Date}</td>
                  <td className="py-3.5 px-4 font-black text-sm text-green-600">
                    {currency(sal.Amount_Paid)}
                  </td>
                  <td className="py-3.5 px-4 text-right flex items-center justify-end gap-2.5">
                    <button
                      onClick={() => setSalaryModal({ open: true, mode: 'edit', data: sal })}
                      className="p-1 text-gray-400 hover:text-blue-600 transition"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteSalary(sal.Salary_ID)}
                      className="p-1 text-gray-400 hover:text-red-600 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {salaries.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400 font-bold">
                    No recorded salaries logged.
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
export type { SalariesProps };
