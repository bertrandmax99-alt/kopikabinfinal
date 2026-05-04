import React from 'react';

export const AdminDashboard = () => {
  return (
    <div>
      <h2 className="text-3xl font-black uppercase text-[#003B73] mb-6">Overview</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border-[4px] border-black p-6 shadow-[8px_8px_0px_#FDC500]">
          <h3 className="font-mono text-sm font-bold text-gray-500 mb-2">Total Requests</h3>
          <p className="text-4xl font-black">0</p>
        </div>
        <div className="bg-white border-[4px] border-black p-6 shadow-[8px_8px_0px_#FDC500]">
          <h3 className="font-mono text-sm font-bold text-gray-500 mb-2">Pending Restocks</h3>
          <p className="text-4xl font-black">0</p>
        </div>
        <div className="bg-white border-[4px] border-black p-6 shadow-[8px_8px_0px_#FDC500]">
          <h3 className="font-mono text-sm font-bold text-gray-500 mb-2">Active Kurirs</h3>
          <p className="text-4xl font-black">0</p>
        </div>
      </div>
    </div>
  );
};
