import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { handleFirestoreError, OperationType } from '../../context/AuthContext';
import { Trash2, UserPlus } from 'lucide-react';

interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'kurir';
  status: 'active' | 'inactive';
}

export const UserManagement = () => {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  // New User Form
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'kurir'>('kurir');

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StaffUser));
        setUsers(docs);
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );
    return () => unsubscribe();
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid || !newEmail || !newName) return;
    
    try {
      await setDoc(doc(db, 'users', newUid), {
        email: newEmail,
        name: newName,
        role: newRole,
        status: 'active',
        createdAt: serverTimestamp()
      });
      setShowModal(false);
      setNewUid(''); setNewEmail(''); setNewName(''); setNewRole('kurir');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${newUid}`);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this user?")) {
      try {
        await deleteDoc(doc(db, 'users', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${id}`);
      }
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-black uppercase text-[#003B73]">User Management</h2>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-[#FDC500] text-[#003B73] px-4 py-2 font-bold uppercase border-[3px] border-black brutal-shadow hover:bg-black hover:text-[#FDC500] flex items-center gap-2 transition-colors"
        >
          <UserPlus size={18} /> Add User
        </button>
      </div>

      <div className="bg-white border-[4px] border-black shadow-[8px_8px_0px_#FDC500] overflow-hidden">
         <table className="w-full text-left font-mono text-sm">
           <thead className="bg-[#003B73] text-white border-b-[4px] border-black font-bold uppercase">
             <tr>
               <th className="p-4">Name</th>
               <th className="p-4">Email</th>
               <th className="p-4">Role</th>
               <th className="p-4">Status</th>
               <th className="p-4 text-center">Actions</th>
             </tr>
           </thead>
           <tbody>
             {users.map((u) => (
               <tr key={u.id} className="border-b-[2px] border-gray-200 hover:bg-gray-50">
                 <td className="p-4 font-bold text-[#003B73]">{u.name}</td>
                 <td className="p-4">{u.email}</td>
                 <td className="p-4">
                   <span className={`px-2 py-1 text-xs font-bold uppercase border-[2px] border-black ${u.role === 'admin' ? 'bg-red-400 text-white' : 'bg-blue-200'}`}>
                     {u.role}
                   </span>
                 </td>
                 <td className="p-4">
                   <span className={`px-2 py-1 text-xs font-bold uppercase ${u.status === 'active' ? 'text-green-600' : 'text-red-500'}`}>
                     {u.status}
                   </span>
                 </td>
                 <td className="p-4 text-center">
                   {u.email !== 'cuansite@gmail.com' && u.email !== auth.currentUser?.email && (
                     <button onClick={() => handleDeleteUser(u.id)} className="p-2 bg-red-100 text-red-600 border-[2px] border-red-200 hover:border-red-600 transition-colors">
                       <Trash2 size={16} />
                     </button>
                   )}
                 </td>
               </tr>
             ))}
             {users.length === 0 && (
               <tr>
                 <td colSpan={5} className="p-4 text-center text-gray-500">No users found.</td>
               </tr>
             )}
           </tbody>
         </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white border-[6px] border-black p-6 w-full max-w-md shadow-[12px_12px_0px_#FDC500]">
            <h3 className="text-2xl font-black uppercase text-[#003B73] mb-4">Add User</h3>
            <form onSubmit={handleAddUser} className="flex flex-col gap-4 font-mono">
              <div>
                <label className="block text-xs font-bold mb-1">Firebase UID</label>
                <input required value={newUid} onChange={e => setNewUid(e.target.value)} className="w-full border-[3px] border-black p-2 outline-none focus:border-[#003B73]" placeholder="e.g. jX9..."/>
                <p className="text-[10px] text-gray-500 mt-1">Get this from Firebase Auth tab after they sign in once.</p>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Email</label>
                <input type="email" required value={newEmail} onChange={e => setNewEmail(e.target.value)} className="w-full border-[3px] border-black p-2 outline-none focus:border-[#003B73]" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Display Name</label>
                <input required value={newName} onChange={e => setNewName(e.target.value)} className="w-full border-[3px] border-black p-2 outline-none focus:border-[#003B73]" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Role</label>
                <select value={newRole} onChange={e => setNewRole(e.target.value as any)} className="w-full border-[3px] border-black p-2 outline-none font-bold uppercase">
                  <option value="kurir">Kurir</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex gap-4 mt-4">
                <button type="submit" className="flex-grow bg-[#003B73] text-white font-bold py-3 uppercase border-[3px] border-black hover:bg-[#FDC500] hover:text-black transition-colors">Save</button>
                <button type="button" onClick={() => setShowModal(false)} className="flex-grow bg-gray-200 text-black font-bold py-3 uppercase border-[3px] border-black hover:bg-gray-300 transition-colors">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
