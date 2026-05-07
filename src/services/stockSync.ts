import { supabase } from '../supabase';

export interface SyncItem {
  inventoryId: string;
  quantity: number;
}

export async function deductStock(items: SyncItem[]): Promise<void> {
  await Promise.all(
    items.map(item =>
      supabase.rpc('deduct_stock', { p_inventory_id: item.inventoryId, p_quantity: item.quantity })
    )
  );
}

export async function addStock(items: SyncItem[]): Promise<void> {
  await Promise.all(
    items.map(item =>
      supabase.rpc('add_stock', { p_inventory_id: item.inventoryId, p_quantity: item.quantity })
    )
  );
}
