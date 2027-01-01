export interface Customer {
  Customer_ID: string;
  Name: string;
  Phone: string;
  Address?: string;
  Care_Preferences?: string;
}

export interface RateCardItem {
  Item_ID: string;
  Category: 'Laundry KG' | 'Dry Cleaning' | 'Steam Iron' | 'Other' | string;
  Item_Name: string;
  Unit: 'Kg' | 'Piece' | string;
  Price: number;
  Item_Category?: 'Men' | 'Women' | 'Household Item' | string;
}

export interface OrderItem {
  Order_ID: string;
  Category: string;
  Item_Name: string;
  Qty_Or_Weight: number;
  Rate: number;
  Subtotal: number;
  Stain_Notes?: string;
}

export interface Order {
  Order_ID: string;
  Customer_ID: string;
  Order_Date: string;
  Delivery_Date?: string;
  Status: 'Received' | 'Processing' | 'Ready' | 'Delivered' | 'Cancelled' | string;
  Total_Amount: number;
  Payment_Mode: 'Cash' | 'Card' | 'UPI' | 'Online' | string;
  Payment_Status: 'Paid' | 'Unpaid' | string;
  Discount?: number;
  Discount_Type?: 'percent' | 'amount';
  Advance?: number;
  items?: OrderItem[];
  customer?: Customer;
}

export interface Expense {
  Expense_ID: string;
  Date: string;
  Category: 'Detergent' | 'Electricity' | 'Rent' | 'Packaging' | 'Other' | string;
  Amount: number;
  Notes?: string;
}

export interface Salary {
  Salary_ID: string;
  Month: string; // YYYY-MM
  Employee_Name: string;
  Role?: string;
  Amount_Paid: number;
  Payment_Date: string;
}

export interface MonthlySummary {
  month: string; // YYYY-MM
  orders: number;
  newCustomers: number;
  revenue: number;
  expenses: number;
  salaries: number;
  profit: number;
}

export interface DashboardData {
  filters: { year: string; month: string };
  availableYears: string[];
  monthlySummary: MonthlySummary[];
  kpis: {
    totalCustomers: number;
    newCustomers: number;
    totalOrders: number;
    pendingOrders: number;
    totalRevenue: number;
    paidAmount: number;
    unpaidAmount: number;
    upiAmount: number;
    cashAmount: number;
    totalExpenses: number;
    totalSalaries: number;
    netProfit: number;
  };
  chartData: MonthlySummary[];
  categoryBreakdown: Record<string, number>;
  recentOrders: Order[];
}
