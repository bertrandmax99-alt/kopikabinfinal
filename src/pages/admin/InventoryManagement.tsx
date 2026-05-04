import React, { useState } from 'react';
import { useMenu, DEFAULT_MENU } from '../../context/MenuContext';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { Package, Plus, Database } from 'lucide-react';

export const InventoryManagement = () => {
  const { menuItems, loading } = useMenu();
  const [isAdding, setIsAdding] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [newItem, setNewItem] = useState({
    id: '', name: '', price: '', cat: 'BEVERAGE', power: '50%', desc: ''
  });
  
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.id || !newItem.name) return;
    
    try {
      await setDoc(doc(db, 'inventory', newItem.id), {
        name: newItem.name,
        price: parseInt(newItem.price) || 0,
        cat: newItem.cat,
        power: newItem.power,
        desc: newItem.desc,
        stockLevel: 0,
        minStockLevel: 10,
        updatedAt: serverTimestamp()
      });
      setIsAdding(false);
      setNewItem({ id: '', name: '', price: '', cat: 'BEVERAGE', power: '50%', desc: '' });
    } catch (err) {
      console.error(err);
      alert("Failed to add Item");
    }
  };

  const handleSeed = async () => {
    setIsSeeding(true);
    try {
      await Promise.all(DEFAULT_MENU.map(async (item) => {
        const docRef = doc(db, 'inventory', item.id);
        await setDoc(docRef, {
          ...item,
          price: parseInt(item.price),
          stockLevel: 100,
          minStockLevel: 20,
          updatedAt: serverTimestamp()
        });
      }));
    } catch (error) {
      console.error("error seeding", error);
      alert("Failed to seed items");
    } finally {
      setIsSeeding(false);
    }
  };

  if (loading) {
     return <div className="p-8 font-mono font-bold text-center">Loading Inventory...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
         <div>
           <h2 className="text-3xl font-black uppercase text-[#003B73]">Inventory Dashboard</h2>
           <p className="font-mono text-sm opacity-80 text-gray-600 mt-1">Manage Central Stock Items (Syncs with Mobile App & Carousel)</p>
         </div>
         <button 
           onClick={() => setIsAdding(!isAdding)}
           className="bg-[#FDC500] text-[#003B73] px-6 py-3 font-bold uppercase tracking-wide border-[3px] border-black hover:bg-black hover:text-[#FDC500] transition-colors flex items-center gap-2 shadow-[4px_4px_0px_#003B73]"
         >
           <Plus size={20} /> Add New Item
         </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddItem} className="bg-white border-[4px] border-black p-6 shadow-[8px_8px_0px_#FDC500] flex flex-col gap-4">
          <h3 className="font-bold text-lg border-b-[2px] border-gray-200 pb-2">Add New Item</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono text-xs font-bold mb-1">Item ID</label>
              <input required value={newItem.id} onChange={e => setNewItem({...newItem, id: e.target.value})} className="w-full border-[2px] border-black p-2 font-mono text-sm" placeholder="e.g. 09" />
            </div>
            <div>
              <label className="block font-mono text-xs font-bold mb-1">Name</label>
              <input required value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} className="w-full border-[2px] border-black p-2 font-mono text-sm" placeholder="e.g. Cosmic Latte" />
            </div>
            <div>
              <label className="block font-mono text-xs font-bold mb-1">Price</label>
              <input required type="number" value={newItem.price} onChange={e => setNewItem({...newItem, price: e.target.value})} className="w-full border-[2px] border-black p-2 font-mono text-sm" placeholder="e.g. 25000" />
            </div>
            <div>
              <label className="block font-mono text-xs font-bold mb-1">Category</label>
              <input required value={newItem.cat} onChange={e => setNewItem({...newItem, cat: e.target.value})} className="w-full border-[2px] border-black p-2 font-mono text-sm" />
            </div>
            <div>
              <label className="block font-mono text-xs font-bold mb-1">Power Level</label>
              <input required value={newItem.power} onChange={e => setNewItem({...newItem, power: e.target.value})} className="w-full border-[2px] border-black p-2 font-mono text-sm" placeholder="e.g. 80%" />
            </div>
            <div className="col-span-1 md:col-span-2 lg:col-span-1">
              <label className="block font-mono text-xs font-bold mb-1">Description</label>
              <input required value={newItem.desc} onChange={e => setNewItem({...newItem, desc: e.target.value})} className="w-full border-[2px] border-black p-2 font-mono text-sm" placeholder="Short description..." />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
             <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 border-[2px] border-black bg-gray-100 font-bold hover:bg-gray-200">Cancel</button>
             <button type="submit" className="px-4 py-2 border-[2px] border-black bg-[#003B73] text-white font-bold tracking-widest hover:bg-black">Save Item</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
         {menuItems.map(item => (
            <div key={item.id} className="bg-white border-[4px] border-black p-4 flex flex-col hover:-translate-y-1 transition-transform shadow-[6px_6px_0px_#003B73]">
               <div className="flex justify-between items-start mb-2">
                 <h4 className="font-black text-xl leading-tight text-[#003B73]">{item.name}</h4>
                 <span className="font-mono text-[10px] font-bold bg-[#FDC500] px-2 py-1 border-[2px] border-black">ID_{item.id}</span>
               </div>
               
               <p className="font-mono text-sm font-bold text-gray-600 mb-4">Rp {Number(item.price).toLocaleString('id-ID')}</p>
               
               <div className="mt-auto border-t-[2px] border-dashed border-gray-300 pt-4">
                 <div className="flex justify-between font-mono text-[10px] mb-1">
                   <span>STOCK LEVEL:</span>
                   <span className={item.stockLevel && item.stockLevel < (item.minStockLevel || 20) ? 'text-red-500 font-bold' : ''}>
                     {item.stockLevel || 0}
                   </span>
                 </div>
                 <div className="w-full h-2 bg-gray-200 overflow-hidden">
                    <div 
                      className={`h-full ${item.stockLevel && item.stockLevel < (item.minStockLevel || 20) ? 'bg-red-500' : 'bg-[#003B73]'}`}
                      style={{ width: `${Math.min(((item.stockLevel || 0) / (item.minStockLevel || 20) * 100), 100)}%` }}
                    />
                 </div>
               </div>
            </div>
         ))}
      </div>
      
      {menuItems.length === 0 && (
         <div className="bg-white border-[4px] border-black p-12 text-center shadow-[8px_8px_0px_#FDC500] flex flex-col items-center">
            <Package className="w-16 h-16 mb-4 text-gray-400" />
            <h3 className="text-xl font-bold font-mono">No Items Found</h3>
            <p className="font-mono text-sm mt-2 mb-6">Click "Add New Item" to initialize inventory.</p>
            <button 
              onClick={handleSeed}
              disabled={isSeeding}
              className="bg-brand-blue text-white px-6 py-3 font-bold uppercase tracking-wide border-[3px] border-black hover:bg-black transition-colors flex items-center gap-2"
            >
              <Database size={20} />
              {isSeeding ? 'Seeding...' : 'Seed Default Drinks'}
            </button>
         </div>
      )}
    </div>
  );
};
