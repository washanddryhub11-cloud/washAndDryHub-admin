import React from 'react';
import 'chart.js/auto';
import { Line, Pie } from 'react-chartjs-2';
import {
  Users,
  UserPlus,
  ShoppingCart,
  Package,
  TrendingUp,
  Receipt,
  Wallet,
  Calendar,
  ClipboardList,
  CheckCircle2,
  Clock,
  Smartphone,
  Banknote
} from 'lucide-react';
import { DashboardData } from '../types';
import KpiCard from '../components/KpiCard';

interface DashboardProps {
  dashboardData: DashboardData | null;
  setActiveTab: (tab: string) => void;
  currency: (val: number) => string;
  selectedYear: string;
  selectedMonth: string;
  onFilterChange: (year: string, month: string) => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const formatMonthLabel = (ym: string) => {
  const [y, m] = ym.split('-');
  const idx = parseInt(m, 10) - 1;
  return MONTH_NAMES[idx] ? `${MONTH_NAMES[idx]} ${y}` : ym;
};

export default function Dashboard({
  dashboardData,
  setActiveTab,
  currency,
  selectedYear,
  selectedMonth,
  onFilterChange
}: DashboardProps) {
  if (!dashboardData) return null;

  const periodLabel =
    selectedMonth === 'all'
      ? selectedYear === 'all'
        ? 'All Time'
        : selectedYear
      : `${MONTH_NAMES[parseInt(selectedMonth, 10) - 1]} ${selectedYear === 'all' ? '(All Years)' : selectedYear}`;

  const selectClass =
    'border border-gray-200 rounded-lg py-1.5 px-3 text-xs font-bold text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="flex flex-col gap-8 print:hidden animate-fade-in">
      {/* Header block */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-gray-900">Welcome Back, Admin!</h2>
          <p className="text-sm text-gray-500">Here's a breakdown of your laundry shop analytics for {periodLabel}.</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-blue-500" />
          <select
            aria-label="Select month"
            value={selectedMonth}
            onChange={(e) => onFilterChange(selectedYear, e.target.value)}
            className={selectClass}
          >
            <option value="all">All Months</option>
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={String(idx + 1).padStart(2, '0')}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Select year"
            value={selectedYear}
            onChange={(e) => onFilterChange(e.target.value, selectedMonth)}
            className={selectClass}
          >
            <option value="all">All Years</option>
            {dashboardData.availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards Grid using reusable common KpiCard component */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          title="Total Customers"
          value={dashboardData.kpis.totalCustomers}
          icon={<Users className="h-6 w-6" />}
          colorClass="bg-blue-50 text-blue-600 border-blue-100"
        />
        <KpiCard
          title="New Customers"
          value={dashboardData.kpis.newCustomers}
          icon={<UserPlus className="h-6 w-6" />}
          colorClass="bg-cyan-50 text-cyan-600 border-cyan-100"
        />
        <KpiCard
          title="Orders Received"
          value={dashboardData.kpis.totalOrders}
          icon={<Package className="h-6 w-6" />}
          colorClass="bg-purple-50 text-purple-600 border-purple-100"
        />
        <KpiCard
          title="Active Orders"
          value={dashboardData.kpis.pendingOrders}
          icon={<ShoppingCart className="h-6 w-6" />}
          colorClass="bg-yellow-50 text-yellow-600 border-yellow-100"
        />
        <KpiCard
          title="Total Revenue"
          value={currency(dashboardData.kpis.totalRevenue)}
          icon={<TrendingUp className="h-6 w-6" />}
          colorClass="bg-green-50 text-green-600 border-green-100"
        />
        <KpiCard
          title="Total Expense"
          value={currency(dashboardData.kpis.totalExpenses + dashboardData.kpis.totalSalaries)}
          icon={<Receipt className="h-6 w-6" />}
          colorClass="bg-orange-50 text-orange-600 border-orange-100"
        />
        <KpiCard
          title={dashboardData.kpis.netProfit >= 0 ? 'Net Profit' : 'Net Loss'}
          value={currency(dashboardData.kpis.netProfit)}
          icon={<Wallet className="h-6 w-6" />}
          colorClass={
            dashboardData.kpis.netProfit >= 0
              ? 'bg-indigo-50 text-indigo-600 border-indigo-100'
              : 'bg-red-50 text-red-600 border-red-100'
          }
        />
      </div>

      {/* Payment split KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          title="Paid Amount"
          value={currency(dashboardData.kpis.paidAmount)}
          icon={<CheckCircle2 className="h-6 w-6" />}
          colorClass="bg-green-50 text-green-600 border-green-100"
        />
        <KpiCard
          title="Unpaid Amount"
          value={currency(dashboardData.kpis.unpaidAmount)}
          icon={<Clock className="h-6 w-6" />}
          colorClass="bg-red-50 text-red-600 border-red-100"
        />
        <KpiCard
          title="UPI Amount"
          value={currency(dashboardData.kpis.upiAmount)}
          icon={<Smartphone className="h-6 w-6" />}
          colorClass="bg-purple-50 text-purple-600 border-purple-100"
        />
        <KpiCard
          title="Cash Amount"
          value={currency(dashboardData.kpis.cashAmount)}
          icon={<Banknote className="h-6 w-6" />}
          colorClass="bg-yellow-50 text-yellow-600 border-yellow-100"
        />
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue vs Expenses Line Chart */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm lg:col-span-2 flex flex-col">
          <h3 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-green-500" />
            Revenue & Expenses Trend (By Month)
          </h3>
          <div className="flex-1 min-h-[220px]">
            <Line
              data={{
                labels: dashboardData.chartData.map((d) => d.month),
                datasets: [
                  {
                    label: 'Revenue',
                    data: dashboardData.chartData.map((d) => d.revenue),
                    borderColor: '#3b82f6',
                    backgroundColor: '#93c5fd',
                    tension: 0.3,
                    fill: false
                  },
                  {
                    label: 'Expenses',
                    data: dashboardData.chartData.map((d) => d.expenses),
                    borderColor: '#ef4444',
                    backgroundColor: '#fca5a5',
                    tension: 0.3,
                    fill: false
                  }
                ]
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: { beginAtZero: true }
                }
              }}
            />
          </div>
        </div>

        {/* Popular Categories Pie Chart */}
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-blue-500" />
            Sales Breakdown (By Category)
          </h3>
          <div className="flex-1 min-h-[220px] flex items-center justify-center">
            {Object.keys(dashboardData.categoryBreakdown).length > 0 ? (
              <Pie
                data={{
                  labels: Object.keys(dashboardData.categoryBreakdown),
                  datasets: [
                    {
                      data: Object.values(dashboardData.categoryBreakdown),
                      backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#6b7280'],
                      borderWidth: 1
                    }
                  ]
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 12 } }
                  }
                }}
              />
            ) : (
              <p className="text-xs text-gray-400 font-bold">No sales data available</p>
            )}
          </div>
        </div>
      </div>

      {/* Month-wise Profit & Loss summary */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <h3 className="text-sm font-bold text-gray-800 mb-4">
          Month-wise Summary ({selectedYear === 'all' ? 'All Years' : selectedYear})
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-400 font-bold uppercase tracking-wider">
                <th className="py-2.5 px-3">Month</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">New Customers</th>
                <th className="py-2.5 px-3 text-right">Revenue</th>
                <th className="py-2.5 px-3 text-right">Expenses (incl. Salaries)</th>
                <th className="py-2.5 px-3 text-right">Profit / Loss</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
              {dashboardData.monthlySummary.map((row) => (
                <tr
                  key={row.month}
                  className={`hover:bg-gray-50 ${
                    selectedMonth !== 'all' && row.month.substring(5, 7) === selectedMonth ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <td className="py-3 px-3 font-bold text-gray-900">{formatMonthLabel(row.month)}</td>
                  <td className="py-3 px-3 text-right">{row.orders}</td>
                  <td className="py-3 px-3 text-right">{row.newCustomers}</td>
                  <td className="py-3 px-3 text-right">{currency(row.revenue)}</td>
                  <td className="py-3 px-3 text-right">{currency(row.expenses)}</td>
                  <td
                    className={`py-3 px-3 text-right font-bold ${
                      row.profit >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {currency(row.profit)} {row.profit >= 0 ? '(Profit)' : '(Loss)'}
                  </td>
                </tr>
              ))}
              {dashboardData.monthlySummary.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-gray-400 font-bold">
                    No data for the selected year.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Row: Recent Orders list */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-gray-800">Recent Activity Orders</h3>
          <button
            onClick={() => setActiveTab('orders')}
            className="text-xs font-bold text-blue-600 hover:text-blue-800"
          >
            View All Orders →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-400 font-bold uppercase tracking-wider">
                <th className="py-2.5 px-3">Order ID</th>
                <th className="py-2.5 px-3">Customer ID</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Amount</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {dashboardData.recentOrders.map((order) => (
                <tr key={order.Order_ID} className="hover:bg-gray-50 text-gray-700">
                  <td className="py-3 px-3 font-bold text-blue-600">{order.Order_ID}</td>
                  <td className="py-3 px-3">{order.Customer_ID}</td>
                  <td className="py-3 px-3">{order.Order_Date}</td>
                  <td className="py-3 px-3 font-bold">{currency(order.Total_Amount)}</td>
                  <td className="py-3 px-3">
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
                  <td className="py-3 px-3">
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
                </tr>
              ))}
              {dashboardData.recentOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-gray-400 font-bold">
                    No orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
