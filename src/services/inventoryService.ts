import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_STORE_ID,
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import type { Product, ProductFormData, TransactionType } from '../types/inventory';

const clampStr = (value: string, max: number) => value.trim().slice(0, max);

const clampInt = (value: number, min: number, max: number) => {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
};

export async function ensureStoreAndMembership(
  uid: string,
  displayName: string,
  email: string
): Promise<void> {
  const safeName = clampStr(displayName || email.split('@')[0] || 'พนักงานคลังสินค้า', 100);
  const safeEmail = clampStr(email, 200);

  // 1. Ensure private PII profile exists
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        email: safeEmail,
        displayName: safeName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privateRef, {
        email: safeEmail,
        displayName: safeName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
  }

  // 2. Ensure store membership exists (Master Gate for products & transactions)
  const memberRef = doc(db, 'stores', DEFAULT_STORE_ID, 'members', uid);
  try {
    const memberSnap = await getDoc(memberRef);
    if (!memberSnap.exists()) {
      await setDoc(memberRef, {
        storeId: DEFAULT_STORE_ID,
        uid,
        displayName: safeName,
        role: 'staff',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${DEFAULT_STORE_ID}/members/${uid}`);
  }

  // 3. Ensure root store document exists
  const storeRef = doc(db, 'stores', DEFAULT_STORE_ID);
  try {
    const storeSnap = await getDoc(storeRef);
    if (!storeSnap.exists()) {
      await setDoc(storeRef, {
        name: '68319100012_test',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${DEFAULT_STORE_ID}`);
  }
}

export async function createProduct(
  form: ProductFormData,
  uid: string,
  staffName: string
): Promise<string> {
  const barcode = clampStr(form.barcode, 64);
  const name = clampStr(form.name, 160);
  const category = clampStr(form.category, 80);
  const unit = clampStr(form.unit, 40);
  const stockQuantity = clampInt(form.stock_quantity, 0, 10000000);
  const minStockAlert = clampInt(form.min_stock_alert, 0, 1000000);

  if (!barcode || !name || !category || !unit) {
    throw new Error('กรุณากรอกข้อมูลสินค้าให้ครบถ้วน');
  }

  const productsCol = collection(db, 'stores', DEFAULT_STORE_ID, 'products');

  // Prevent duplicate barcode inside the store
  try {
    const dupQuery = query(
      productsCol,
      where('storeId', '==', DEFAULT_STORE_ID),
      where('barcode', '==', barcode),
      limit(1)
    );
    const dupSnap = await getDocs(dupQuery);
    if (!dupSnap.empty) {
      throw new Error(`รหัส Barcode "${barcode}" มีอยู่ในระบบแล้ว`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('รหัส Barcode')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.LIST, `stores/${DEFAULT_STORE_ID}/products`);
  }

  const productRef = doc(productsCol);
  const batch = writeBatch(db);

  batch.set(productRef, {
    storeId: DEFAULT_STORE_ID,
    barcode,
    name,
    category,
    stock_quantity: stockQuantity,
    min_stock_alert: minStockAlert,
    unit,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (stockQuantity > 0) {
    const txRef = doc(collection(db, 'stores', DEFAULT_STORE_ID, 'stock_transactions'));
    batch.set(txRef, {
      storeId: DEFAULT_STORE_ID,
      productId: productRef.id,
      productName: name,
      barcode,
      unit,
      type: 'IN',
      quantity: stockQuantity,
      previousStock: 0,
      newStock: stockQuantity,
      staffName: clampStr(staffName || 'พนักงานคลังสินค้า', 100),
      staffUid: uid,
      note: 'ยอดตั้งต้นเมื่อเพิ่มสินค้าใหม่',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return productRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${DEFAULT_STORE_ID}/products/${productRef.id}`);
  }
}

export async function updateProduct(
  productId: string,
  form: ProductFormData,
  existingProducts: Product[]
): Promise<void> {
  const barcode = clampStr(form.barcode, 64);
  const name = clampStr(form.name, 160);
  const category = clampStr(form.category, 80);
  const unit = clampStr(form.unit, 40);
  const stockQuantity = clampInt(form.stock_quantity, 0, 10000000);
  const minStockAlert = clampInt(form.min_stock_alert, 0, 1000000);

  if (!barcode || !name || !category || !unit) {
    throw new Error('กรุณากรอกข้อมูลสินค้าให้ครบถ้วน');
  }

  const duplicate = existingProducts.find(
    (item) => item.id !== productId && item.barcode.toLowerCase() === barcode.toLowerCase()
  );
  if (duplicate) {
    throw new Error(`รหัส Barcode "${barcode}" ซ้ำกับสินค้า "${duplicate.name}"`);
  }

  const productRef = doc(db, 'stores', DEFAULT_STORE_ID, 'products', productId);
  try {
    await updateDoc(productRef, {
      barcode,
      name,
      category,
      stock_quantity: stockQuantity,
      min_stock_alert: minStockAlert,
      unit,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${DEFAULT_STORE_ID}/products/${productId}`);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const productRef = doc(db, 'stores', DEFAULT_STORE_ID, 'products', productId);
  try {
    await deleteDoc(productRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${DEFAULT_STORE_ID}/products/${productId}`);
  }
}

export class StockValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StockValidationError';
  }
}

export async function recordStockMovement(params: {
  productId: string;
  type: TransactionType;
  quantity: number;
  staffName: string;
  note?: string;
}): Promise<{ previousStock: number; newStock: number }> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new StockValidationError('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const qty = clampInt(params.quantity, 0, 1000000);
  if (qty <= 0) {
    throw new StockValidationError('กรุณาระบุจำนวนสินค้ามากกว่า 0');
  }

  const safeStaff = clampStr(
    params.staffName || auth.currentUser?.displayName || auth.currentUser?.email || 'พนักงาน',
    100
  );
  const safeNote = clampStr(params.note || '', 300);

  const productRef = doc(db, 'stores', DEFAULT_STORE_ID, 'products', params.productId);
  const txRef = doc(collection(db, 'stores', DEFAULT_STORE_ID, 'stock_transactions'));

  try {
    const result = await runTransaction(db, async (transaction) => {
      const productSnap = await transaction.get(productRef);
      if (!productSnap.exists()) {
        throw new StockValidationError('ไม่พบข้อมูลสินค้าในระบบ');
      }

      const data = productSnap.data();
      const previousStock = Number(data.stock_quantity ?? 0);
      const unit = String(data.unit ?? 'ชิ้น');

      if (params.type === 'OUT' && qty > previousStock) {
        throw new StockValidationError(
          `ไม่สามารถเบิกจ่ายเกินจำนวนคงเหลือได้ (คงเหลือ ${previousStock.toLocaleString('th-TH')} ${unit})`
        );
      }

      const newStock = params.type === 'IN' ? previousStock + qty : previousStock - qty;

      transaction.update(productRef, {
        stock_quantity: newStock,
        updatedAt: serverTimestamp(),
      });

      transaction.set(txRef, {
        storeId: DEFAULT_STORE_ID,
        productId: params.productId,
        productName: clampStr(String(data.name ?? ''), 160),
        barcode: clampStr(String(data.barcode ?? ''), 64),
        unit: clampStr(unit, 40),
        type: params.type,
        quantity: qty,
        previousStock,
        newStock,
        staffName: safeStaff,
        staffUid: uid,
        note: safeNote,
        createdAt: serverTimestamp(),
      });

      return { previousStock, newStock };
    });

    return result;
  } catch (error) {
    if (error instanceof StockValidationError) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `stores/${DEFAULT_STORE_ID}/products/${params.productId}`
    );
  }
}

export async function seedSampleProducts(uid: string, staffName: string): Promise<number> {
  const productsCol = collection(db, 'stores', DEFAULT_STORE_ID, 'products');
  const existing = await getDocs(
    query(productsCol, where('storeId', '==', DEFAULT_STORE_ID), limit(1))
  );
  if (!existing.empty) {
    return 0;
  }

  const samples: ProductFormData[] = [
    {
      barcode: '8850999320015',
      name: 'น้ำดื่มตราสิงห์ 600 มล.',
      category: 'เครื่องดื่ม',
      stock_quantity: 48,
      min_stock_alert: 12,
      unit: 'ขวด',
    },
    {
      barcode: '8850123110021',
      name: 'กาแฟกระป๋องเบอร์ดี้ โรบัสต้า 180 มล.',
      category: 'เครื่องดื่ม',
      stock_quantity: 5,
      min_stock_alert: 10,
      unit: 'กระป๋อง',
    },
    {
      barcode: '8850987114502',
      name: 'บะหมี่กึ่งสำเร็จรูป รสต้มยำกุ้ง (แพ็ค 5)',
      category: 'อาหารแห้งและบะหมี่',
      stock_quantity: 18,
      min_stock_alert: 8,
      unit: 'แพ็ค',
    },
    {
      barcode: '8851123450098',
      name: 'นม UHT รสจืด 225 มล.',
      category: 'สินค้าแช่เย็น/นม',
      stock_quantity: 4,
      min_stock_alert: 12,
      unit: 'กล่อง',
    },
    {
      barcode: '8850006321149',
      name: 'น้ำยาล้างจานสูตรมะนาว 500 มล.',
      category: 'ของใช้ในบ้าน',
      stock_quantity: 14,
      min_stock_alert: 5,
      unit: 'ถุง',
    },
    {
      barcode: '8852241008812',
      name: 'กระดาษทิชชู่เช็ดหน้า (แพ็ค 4 ห่อ)',
      category: 'ของใช้ในบ้าน',
      stock_quantity: 2,
      min_stock_alert: 6,
      unit: 'แพ็ค',
    },
  ];

  const batch = writeBatch(db);
  const safeStaff = clampStr(staffName || 'พนักงานคลังสินค้า', 100);

  for (const item of samples) {
    const productRef = doc(productsCol);
    batch.set(productRef, {
      storeId: DEFAULT_STORE_ID,
      barcode: item.barcode,
      name: item.name,
      category: item.category,
      stock_quantity: item.stock_quantity,
      min_stock_alert: item.min_stock_alert,
      unit: item.unit,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const txRef = doc(collection(db, 'stores', DEFAULT_STORE_ID, 'stock_transactions'));
    batch.set(txRef, {
      storeId: DEFAULT_STORE_ID,
      productId: productRef.id,
      productName: item.name,
      barcode: item.barcode,
      unit: item.unit,
      type: 'IN',
      quantity: item.stock_quantity,
      previousStock: 0,
      newStock: item.stock_quantity,
      staffName: safeStaff,
      staffUid: uid,
      note: 'นำเข้าข้อมูลสินค้าเริ่มต้น',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return samples.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${DEFAULT_STORE_ID}/products`);
  }
}
