import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { DEFAULT_STORE_ID, OperationType, db, handleFirestoreError } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import type { Product, StockTransaction } from '../types/inventory';

export function useInventoryRealtime() {
  const { user, authReady, storeReady } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingTransactions, setLoadingTransactions] = useState(true);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !storeReady || !uid) {
      setProducts([]);
      setTransactions([]);
      setLoadingProducts(false);
      setLoadingTransactions(false);
      return;
    }

    setLoadingProducts(true);
    setLoadingTransactions(true);

    const productsPath = `stores/${DEFAULT_STORE_ID}/products`;
    const productsQuery = query(
      collection(db, productsPath),
      where('storeId', '==', DEFAULT_STORE_ID),
      limit(250)
    );

    const unsubProducts = onSnapshot(
      productsQuery,
      (snapshot) => {
        const items: Product[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            storeId: String(data.storeId ?? DEFAULT_STORE_ID),
            barcode: String(data.barcode ?? ''),
            name: String(data.name ?? ''),
            category: String(data.category ?? 'อื่นๆ'),
            stock_quantity: Number(data.stock_quantity ?? 0),
            min_stock_alert: Number(data.min_stock_alert ?? 0),
            unit: String(data.unit ?? 'ชิ้น'),
            createdBy: String(data.createdBy ?? ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        items.sort((a, b) => a.name.localeCompare(b.name, 'th'));
        setProducts(items);
        setLoadingProducts(false);
      },
      (error) => {
        setLoadingProducts(false);
        handleFirestoreError(error, OperationType.LIST, productsPath);
      }
    );

    const txPath = `stores/${DEFAULT_STORE_ID}/stock_transactions`;
    const txQuery = query(
      collection(db, txPath),
      where('storeId', '==', DEFAULT_STORE_ID),
      limit(250)
    );

    const unsubTx = onSnapshot(
      txQuery,
      (snapshot) => {
        const items: StockTransaction[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            storeId: String(data.storeId ?? DEFAULT_STORE_ID),
            productId: String(data.productId ?? ''),
            productName: String(data.productName ?? ''),
            barcode: String(data.barcode ?? ''),
            unit: String(data.unit ?? 'ชิ้น'),
            type: data.type === 'OUT' ? 'OUT' : 'IN',
            quantity: Number(data.quantity ?? 0),
            previousStock: Number(data.previousStock ?? 0),
            newStock: Number(data.newStock ?? 0),
            staffName: String(data.staffName ?? ''),
            staffUid: String(data.staffUid ?? ''),
            note: String(data.note ?? ''),
            createdAt: data.createdAt ?? null,
          };
        });
        items.sort((a, b) => {
          const ta = a.createdAt ? a.createdAt.toMillis() : Date.now();
          const tb = b.createdAt ? b.createdAt.toMillis() : Date.now();
          return tb - ta;
        });
        setTransactions(items);
        setLoadingTransactions(false);
      },
      (error) => {
        setLoadingTransactions(false);
        handleFirestoreError(error, OperationType.LIST, txPath);
      }
    );

    return () => {
      unsubProducts();
      unsubTx();
    };
  }, [authReady, storeReady, uid]);

  return {
    products,
    transactions,
    loading: loadingProducts || loadingTransactions,
  };
}
