export interface User {
    token: string;
    role: 'admin' | 'cashier';
    tenantId: string;
  }
  
  export interface Product {
    _id: string;
    name: string;
    sku: string;
    price: number;
    stock: number;
  }
  
  export interface CartItem {
    product: Product;
    quantity: number;
  }
  
  export interface Order {
    _id: string;
    status: 'pending_payment' | 'paid' | 'failed';
    items: Array<{
      productId: string;
      name: string;
      quantity: number;
      price: number;
    }>;
    totalAmount: number;
  }
  
  export interface SalesReport {
    totalRevenue: number;
    totalMargin: number;
    topProducts: Array<{
      name: string;
      totalQty: number;
      revenue: number;
    }>;
  }