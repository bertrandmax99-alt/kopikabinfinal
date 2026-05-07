import { useEffect } from 'react';
import { supabase } from '../supabase';
import { deductStock } from '../services/stockSync';

export function useTransactionStockSync(userId: string | null) {
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`tx-stock-sync-${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'transactions', filter: `kurir_id=eq.${userId}` },
        async (payload) => {
          const tx = payload.new as any;
          if (tx.type !== 'sale') return;
          try {
            await deductStock(tx.items);
          } catch (err) {
            console.error('[StockSync] deductStock failed:', err);
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId]);
}
