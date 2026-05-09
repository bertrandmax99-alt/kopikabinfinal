import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import { Package, ShoppingCart, Clock } from 'lucide-react';

interface DashboardData {
  stock: {
    inventory_id: string;
    quantity: number;
    inventory: { name: string; min_stock_level?: number };
  }[];
  latestRequest: { id: string; status: string; created_at: string } | null;
  todayRevenue: number;
  todayActivity: number;
}

export const KurirDashboard = () => {
  const [data, setData] = useState<DashboardData>({
    stock: [],
    latestRequest: null,
    todayRevenue: 0,
    todayActivity: 0,
  });

  useEffect(() => {
    apiRequest<DashboardData>('/api/dashboard/kurir')
      .then(setData)
      .catch(console.error);
  }, []);

  const lowStock = data.stock.filter(row => row.quantity <= (row.inventory?.min_stock_level ?? 3));

  return (
    <div className="flex flex-col gap-4 max-w-lg mx-auto w-full">
      <div className="bg-white border-[4px] border-black p-4 shadow-[4px_4px_0px_#FDC500]">
        <div className="flex items-center gap-3 mb-3">
          <Package className="text-[#003B73]" size={24} />
          <h2 className="font-black text-xl uppercase text-[#003B73]">Current Stock</h2>
        </div>
        <p className="font-mono text-sm text-gray-600">
          {data.stock.length === 0
            ? 'No stock assigned yet.'
            : `${data.stock.length} assigned items. ${lowStock.length} low or empty.`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#003B73] text-white border-[4px] border-black p-4 shadow-[4px_4px_0px_#FDC500]">
          <ShoppingCart className="text-[#FDC500] mb-2" size={22} />
          <p className="font-mono text-[10px] opacity-80 uppercase">Today</p>
          <p className="font-black text-lg text-[#FDC500] break-words">Rp {data.todayRevenue.toLocaleString('id-ID')}</p>
        </div>
        <div className="bg-white border-[4px] border-black p-4 shadow-[4px_4px_0px_#003B73]">
          <Clock className="text-[#003B73] mb-2" size={22} />
          <p className="font-mono text-[10px] text-gray-500 uppercase">Sales Count</p>
          <p className="font-black text-2xl text-[#003B73]">{data.todayActivity}</p>
        </div>
      </div>

      <div className="bg-[#003B73] text-white border-[4px] border-black p-4 shadow-[4px_4px_0px_#FDC500]">
        <h2 className="font-black text-xl uppercase mb-1 text-[#FDC500]">Latest Request</h2>
        {data.latestRequest ? (
          <div className="flex justify-between items-center gap-3 mt-2">
            <span className="font-mono text-xs">REQ-{data.latestRequest.id.slice(0, 8)}</span>
            <span className="px-2 py-1 bg-yellow-400 text-black font-bold text-xs uppercase">{data.latestRequest.status}</span>
          </div>
        ) : (
          <p className="font-mono text-sm opacity-80 mt-2">No requests submitted yet.</p>
        )}
      </div>

      {data.stock.length > 0 && (
        <div className="bg-white border-[4px] border-black overflow-hidden">
          <div className="px-4 py-2 bg-gray-50 border-b-[2px] border-black font-mono text-[10px] font-bold uppercase text-gray-500">
            Assigned Inventory
          </div>
          {data.stock.slice(0, 6).map(row => (
            <div key={row.inventory_id} className="flex justify-between gap-3 px-4 py-3 border-b border-gray-100 last:border-b-0 font-mono text-sm">
              <span className="font-bold text-[#003B73] break-words">{row.inventory?.name ?? row.inventory_id}</span>
              <span className="shrink-0">x{row.quantity}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
