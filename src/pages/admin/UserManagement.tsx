import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { handleFirestoreError, OperationType } from '../../utils/firestoreErrorHandler';
import { Trash2, UserPlus } from 'lucide-react';

interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'kurir';
  status: 'active' | 'inactive';
}

export const UserManagement = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'kurir'>('kurir');
  const [modalError, setModalError] = useState('');

  const reload = async () => {
    try {
      setUsers(await apiRequest<StaffUser[]>('/api/users'));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'profiles');
    }
    setLoading(false);
  };

  useEffect(() => {
    reload();
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newName || !newPassword) return;
    setModalError('');
    try {
      await apiRequest('/api/users', {
        method: 'POST',
        body: JSON.stringify({ email: newEmail, name: newName, password: newPassword, role: newRole }),
      });

      setShowModal(false);
      setNewEmail(''); setNewName(''); setNewPassword(''); setNewRole('kurir');
      reload();
    } catch (err: any) {
      const msg = err?.message || 'Failed to create user';
      setModalError(msg);
      handleFirestoreError(err, OperationType.CREATE, `profiles/${newEmail}`);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await apiRequest(`/api/users/${id}`, { method: 'DELETE' });
      reload();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `profiles/${id}`);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <h2 className="text-3xl font-black uppercase text-[#003B73]">User Management</h2>
        <button
          onClick={() => { setShowModal(true); setModalError(''); }}
          className="bg-[#FDC500] text-[#003B73] px-4 py-2 font-bold uppercase border-[3px] border-black brutal-shadow hover:bg-black hover:text-[#FDC500] flex items-center gap-2 transition-colors"
        >
          <UserPlus size={18} /> Add User
        </button>
      </div>

      <div className="hidden md:block bg-white border-[4px] border-black shadow-[8px_8px_0px_#FDC500] overflow-hidden">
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
                   {u.email !== currentUser?.email && (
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

      <div className="md:hidden flex flex-col gap-4">
        {users.map(u => (
          <div key={u.id} className="bg-white border-[4px] border-black p-4 shadow-[5px_5px_0px_#FDC500]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-black text-lg text-[#003B73] break-words">{u.name}</p>
                <p className="font-mono text-xs text-gray-500 break-all">{u.email}</p>
              </div>
              {u.email !== currentUser?.email && (
                <button onClick={() => handleDeleteUser(u.id)} className="p-2 bg-red-100 text-red-600 border-[2px] border-red-200 shrink-0">
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            <div className="flex gap-2 mt-4 flex-wrap">
              <span className={`px-2 py-1 text-xs font-bold uppercase border-[2px] border-black ${u.role === 'admin' ? 'bg-red-400 text-white' : 'bg-blue-200'}`}>
                {u.role}
              </span>
              <span className={`px-2 py-1 text-xs font-bold uppercase border-[2px] border-black ${u.status === 'active' ? 'text-green-600 bg-green-50' : 'text-red-500 bg-red-50'}`}>
                {u.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white border-[6px] border-black p-6 w-full max-w-md shadow-[12px_12px_0px_#FDC500]">
            <h3 className="text-2xl font-black uppercase text-[#003B73] mb-4">Add User</h3>
            {modalError && (
              <div className="mb-2 p-3 bg-red-100 border-[2px] border-red-500 text-red-700 font-mono text-sm font-bold">
                {modalError}
              </div>
            )}
            <form onSubmit={handleAddUser} className="flex flex-col gap-4 font-mono">
              <div>
                <label className="block text-xs font-bold mb-1">Email</label>
                <input type="email" required value={newEmail} onChange={e => setNewEmail(e.target.value)} className="w-full border-[3px] border-black p-2 outline-none focus:border-[#003B73]" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Display Name</label>
                <input required value={newName} onChange={e => setNewName(e.target.value)} className="w-full border-[3px] border-black p-2 outline-none focus:border-[#003B73]" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Password (min 8)</label>
                <input type="password" required minLength={8} value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full border-[3px] border-black p-2 outline-none focus:border-[#003B73]" />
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
