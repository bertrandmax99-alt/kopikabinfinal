import React from 'react';

export const KurirDashboard = () => {
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white border-[4px] border-black p-4 shadow-[4px_4px_0px_#FDC500]">
        <h2 className="font-black text-xl uppercase mb-1 text-[#003B73]">Current Stock</h2>
        <p className="font-mono text-sm text-gray-600">You are running low on 2 items.</p>
      </div>

      <div className="bg-[#003B73] text-white border-[4px] border-black p-4 shadow-[4px_4px_0px_#FDC500]">
        <h2 className="font-black text-xl uppercase mb-1 text-[#FDC500]">Latest Request</h2>
        <div className="flex justify-between items-center mt-2">
          <span className="font-mono text-xs">REQ-2024</span>
          <span className="px-2 py-1 bg-yellow-400 text-black font-bold text-xs uppercase">Pending</span>
        </div>
      </div>
    </div>
  );
};
