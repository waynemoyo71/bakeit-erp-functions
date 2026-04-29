export interface StockItem {
  id?: string;
  name: string;
  quantity: number;
  warehouse: string;
  createdBy: string;
  timestamp: string;
}

export interface Production {
  id?: string;
  jobCard: string;
  plan: string;
  quantity: number;
  warehouse: string;
  user: string;
  date: string;
}

export interface Report {
  id?: string;
  type: string;
  item: string;
  qty: number;
  warehouse: string;
  user: string;
  date: string;
}

export interface User {
  uid: string;
  email: string;
  role: "admin" | "manager" | "staff";
}
