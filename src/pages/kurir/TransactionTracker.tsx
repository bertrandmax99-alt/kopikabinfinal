import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { useMenu } from '../../context/MenuContext';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';
import { Plus, Minus, ShoppingCart, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface SaleItem {
  inventoryId: string;
  name: string;
  price: number;
  quantity: number;
}

interface Transaction {
  id: string;
  kurir_id: string;
  kurir_name: string;
  items: SaleItem[];
  total_amount: number;
  created_at: string;
}

export const TransactionTracker = () => {
  const { user, userData } = useAuth();
  const { menuItems, loading: loadingInv } = useMenu();
  const inventory = menuItems.map(i => ({ id: i.id, name: i.name, price: Number(i.price), stockLevel: i.stockLevel ?? 0 }));
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data, error: err } = await supabase
        .from('transactions')
        .select('*')
        .eq('kurir_id', user.id)
        .order('created_at', { ascending: false });
      if (err) handleFirestoreError(err, OperationType.LIST, 'transactions');
      else setTransactions(data ?? []);
      setLoadingTx(false);
    })();
  }, [user]);

  const getQty = (id: string) => cart.find(c => c.inventoryId === id)?.quantity || 0;

  const updateCart = (item: { id: string; name: string; price: number; stockLevel: number }, delta: number) => {
    setCart(prev => {
      const existing = prev.find(c => c.inventoryId === item.id);
      if (existing) {
        const newQty = Math.max(0, existing.quantity + delta);
        if (newQty === 0) return prev.filter(c => c.inventoryId !== item.id);
        return prev.map(c => c.inventoryId === item.id ? { ...c, quantity: newQty } : c);
      } else if (delta > 0) {
        return [...prev, { inventoryId: item.id, name: item.name, price: item.price, quantity: delta }];
      }
      return prev;
    });
  };

  const total = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  const handleSubmit = async () => {
    if (!user || cart.length === 0) return;
    setIsSubmitting(true);
    setError('');
    try {
      const { data, error: insertErr } = await supabase
        .from('transactions')
        .insert({
          kurir_id: user.id,
          kurir_name: userData?.name || user.email,
          items: cart,
          total_amount: total,
          type: 'sale',
        })
        .select()
        .single();
      if (insertErr) throw insertErr;

      setTransactions(prev => [data, ...prev]);
      setCart([]);
    } catch (err: any) {
      setError('Failed to record sale. Try again.');
      handleFirestoreError(err, OperationType.CREATE, 'transactions');
    } finally {
      setIsSubmitting(false);
    }
  };

  const todayTotal = transactions
    .filter(t => new Date(t.created_at).toDateString() === new Date().toDateString())
    .reduce((sum, t) => sum + t.total_amount, 0);

  return (
    <div className="flex flex-col gap-4 max-w-lg mx-auto w-full">
      <div className="bg-[#003B73] text-white border-[4px] border-black p-4 shadow-[4px_4px_0px_#FDC500]">
        <h2 className="font-black text-xl uppercase mb-1">Record Sale</h2>
        <p className="font-mono text-xs opacity-80">Select items sold to update stock and record transaction.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white border-[4px] border-black p-3 text-center">
          <p className="font-mono text-[10px] text-gray-500 uppercase">Today's Sales</p>
          <p className="font-black text-xl text-[#003B73]">Rp {todayTotal.toLocaleString('id-ID')}</p>
        </div>
        <div className="bg-white border-[4px] border-black p-3 text-center">
          <p className="font-mono text-[10px] text-gray-500 uppercase">Total Transactions</p>
          <p className="font-black text-xl text-[#003B73]">{transactions.length}</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border-[3px] border-red-500 text-red-700 p-3 flex items-start gap-3">
          <AlertCircle className="shrink-0 mt-0.5" size={18} />
          <p className="font-mono text-sm font-bold">{error}</p>
        </div>
      )}

      {loadingInv ? (
        <div className="bg-white border-[4px] border-black p-8 text-center font-mono font-bold">Loading menu...</div>
      ) : (
        <div className="bg-white border-[4px] border-black shadow-[4px_4px_0px_#FDC500] overflow-hidden">
          <div className="bg-gray-50 px-4 py-2 border-b-[2px] border-black font-mono text-[10px] font-bold uppercase text-gray-500">
            Select Items Sold
          </div>
          {inventory.map((item, i) => (
            <div key={item.id} className={`p-4 flex items-center justify-between ${i !== inventory.length - 1 ? 'border-b-[2px] border-gray-200' : ''}`}>
              <div>
                <h4 className="font-bold text-[#003B73]">{item.name}</h4>
                <p className="font-mono text-[10px] text-gray-500">
                  Rp {item.price.toLocaleString('id-ID')} · Stock: {item.stockLevel}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => updateCart(item, -1)}
                  disabled={getQty(item.id) === 0}
                  className="w-8 h-8 flex items-center justify-center border-[2px] border-black bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
                >
                  <Minus size={16} />
                </button>
                <span className="font-mono font-bold w-6 text-center">{getQty(item.id)}</span>
                <button
                  type="button"
                  onClick={() => updateCart(item, 1)}
                  className="w-8 h-8 flex items-center justify-center border-[2px] border-black bg-[#FDC500] hover:bg-[#e5b200] transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {cart.length > 0 && (
        <div className="bg-white border-[4px] border-black p-4 shadow-[4px_4px_0px_#FDC500]">
          <p className="font-black uppercase text-sm text-[#003B73] mb-3 border-b-[2px] border-gray-200 pb-2">Order Summary</p>
          {cart.map((c, i) => (
            <div key={i} className="flex justify-between font-mono text-sm py-1">
              <span>{c.name} ×{c.quantity}</span>
              <span className="font-bold">Rp {(c.price * c.quantity).toLocaleString('id-ID')}</span>
            </div>
          ))}
          <div className="flex justify-between font-black text-base border-t-[2px] border-black mt-2 pt-2">
            <span>TOTAL</span>
            <span className="text-[#003B73]">Rp {total.toLocaleString('id-ID')}</span>
          </div>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={cart.length === 0 || isSubmitting}
        className="w-full bg-[#003B73] text-[#FDC500] font-black py-4 uppercase tracking-widest border-[4px] border-black hover:bg-black hover:text-[#FDC500] transition-colors flex items-center justify-center gap-2 shadow-[4px_4px_0px_#FDC500] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#003B73]"
      >
        {isSubmitting ? 'Processing...' : (
          <><ShoppingCart size={20} /> Record Sale</>
        )}
      </button>

      <div className="bg-white border-[4px] border-black overflow-hidden">
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="w-full flex items-center justify-between p-4 font-black uppercase text-[#003B73] hover:bg-gray-50 transition-colors"
        >
          <span>Transaction History</span>
          {showHistory ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>

        {showHistory && (
          <div className="border-t-[2px] border-black">
            {loadingTx ? (
              <p className="p-4 font-mono text-sm text-center">Loading...</p>
            ) : transactions.length === 0 ? (
              <p className="p-4 font-mono text-sm text-gray-500 text-center">No transactions yet.</p>
            ) : (
              transactions.map(tx => (
                <div key={tx.id} className="border-b-[2px] border-gray-100 p-4">
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-mono text-[10px] text-gray-400">
                      {new Date(tx.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <span className="font-black text-sm text-[#003B73]">Rp {tx.total_amount.toLocaleString('id-ID')}</span>
                  </div>
                  {(tx.items ?? []).map((item, i) => (
                    <div key={i} className="flex justify-between font-mono text-xs text-gray-600">
                      <span>{item.name}</span>
                      <span>×{item.quantity}</span>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
