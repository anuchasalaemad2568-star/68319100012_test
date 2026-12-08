import { Timestamp } from 'firebase/firestore';

export type TransactionType = 'IN' | 'OUT';

export type NavTab = 'dashboard' | 'products' | 'scanner' | 'history';

export interface Product {
  id: string;
  storeId: string;
  barcode: string;
  name: string;
  category: string;
  stock_quantity: number;
  min_stock_alert: number;
  unit: string;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ProductFormData {
  barcode: string;
  name: string;
  category: string;
  stock_quantity: number;
  min_stock_alert: number;
  unit: string;
}

export interface StockTransaction {
  id: string;
  storeId: string;
  productId: string;
  productName: string;
  barcode: string;
  unit: string;
  type: TransactionType;
  quantity: number;
  previousStock: number;
  newStock: number;
  staffName: string;
  staffUid: string;
  note: string;
  createdAt: Timestamp | null;
}

export interface StoreMember {
  storeId: string;
  uid: string;
  displayName: string;
  role: 'staff' | 'manager';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export const PRODUCT_CATEGORIES = [
  'เครื่องดื่ม',
  'อาหารแห้งและบะหมี่',
  'ขนมขบเคี้ยว',
  'ของใช้ในบ้าน',
  'ผลิตภัณฑ์ดูแลร่างกาย',
  'เครื่องเขียนและอุปกรณ์',
  'สินค้าแช่เย็น/นม',
  'อื่นๆ',
] as const;

export const PRODUCT_UNITS = [
  'ชิ้น',
  'ขวด',
  'กระป๋อง',
  'กล่อง',
  'แพ็ค',
  'ซอง',
  'ถุง',
  'ลัง',
] as const;
