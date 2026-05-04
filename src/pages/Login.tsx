import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { KopiKabinLogo } from '../components/KopiKabinLogo';
import { Loader2 } from 'lucide-react';

export const Login = ({ type }: { type: 'admin' | 'kurir' }) => {
  const { user, userData, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    if (!loading && user && userData) {
      if (userData.status === 'missing') {
         setError('Account not registered. Please contact administrator.');
         setIsLoggingIn(false);
         auth.signOut();
      } else {
        // If they are logging into admin but are a kurir or specific blocked email
        if (type === 'admin' && (userData.role !== 'admin' || user.email === 'bertrand.max.99@gmail.com')) {
           setError('Access Denied: You do not have admin privileges.');
           setIsLoggingIn(false);
           auth.signOut();
        } 
        // If they are logging into admin and ARE an admin
        else if (type === 'admin' && userData.role === 'admin' && user.email !== 'bertrand.max.99@gmail.com') {
           navigate('/admin');
        }
        // If they are logging into kurir and are a kurir (or admin)
        else if (type === 'kurir') {
           if (userData.role === 'kurir' || userData.role === 'admin') {
             navigate('/kurir');
           } else {
             setError('Access Denied: You do not have kurir access.');
             setIsLoggingIn(false);
             auth.signOut();
           }
        }
      }
    } else if (!loading && user && userData === null) {
      // In case Firestore failed to fetch the user document
      setError('System Error: Could not verify permissions. Please try again.');
      setIsLoggingIn(false);
      auth.signOut();
    }
  }, [user, userData, loading, navigate, type]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      setError(err.message || 'Failed to login');
      setIsLoggingIn(false);
    }
  };

  if (loading || isLoggingIn) {
    return (
      <div className={`min-h-screen ${type === 'admin' ? 'bg-[#003B73]' : 'bg-[#FDC500]'} flex items-center justify-center`}>
        <Loader2 className={`w-12 h-12 ${type === 'admin' ? 'text-white' : 'text-[#003B73]'} animate-spin`} />
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${type === 'admin' ? 'bg-[#003B73]' : 'bg-[#FDC500]'} flex flex-col items-center justify-center p-4`}>
        <div className={`w-full max-w-sm sm:max-w-md bg-white border-[4px] sm:border-[6px] border-black p-6 sm:p-8 text-black shadow-[8px_8px_0px_${type === 'admin' ? '#FDC500' : '#003B73'}] sm:shadow-[12px_12px_0px_${type === 'admin' ? '#FDC500' : '#003B73'}] relative transform hover:-translate-y-1 transition-transform mt-8`}>
        <div className={`absolute -top-10 sm:-top-12 left-1/2 -ml-12 sm:-left-4 sm:ml-0 w-20 h-20 sm:w-24 sm:h-24 ${type === 'admin' ? 'bg-[#FDC500]' : 'bg-white'} border-[4px] border-black rounded-full flex items-center justify-center`}>
          <KopiKabinLogo className={`w-10 h-10 sm:w-12 sm:h-12 ${type === 'kurir' ? 'text-[#003B73]' : ''}`} />
        </div>
        
        <div className="mt-8 sm:mt-8 mb-6 sm:mb-8 text-center sm:text-left">
          <h1 className="text-2xl sm:text-3xl font-black uppercase mb-1 sm:mb-2 text-[#003B73] leading-none">
            {type === 'admin' ? 'System Login' : 'Kurir Portal'}
          </h1>
          <p className="font-mono text-[10px] sm:text-sm font-bold text-gray-500 tracking-widest uppercase">
            {type === 'admin' ? 'Admin Access Only' : 'Staff Operations'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-100 border-[2px] border-red-500 text-red-700 font-mono text-sm font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-4 mb-4">
          <input 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address" 
            className="w-full border-[3px] border-black p-3 outline-none focus:border-[#003B73] font-mono text-sm" 
            required 
          />
          <input 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password" 
            className="w-full border-[3px] border-black p-3 outline-none focus:border-[#003B73] font-mono text-sm" 
            required 
          />
          <button 
            type="submit"
            className={`w-full ${type === 'admin' ? 'bg-[#003B73] text-white hover:text-[#FDC500]' : 'bg-[#FDC500] text-[#003B73] hover:text-white'} font-black uppercase tracking-widest py-4 border-[4px] border-black hover:bg-black transition-colors relative overflow-hidden group`}
          >
            <span className="relative z-10">Sign In</span>
          </button>
        </form>
        
        <p className="text-center font-mono text-xs text-gray-400 mt-4">Restricted Access // Authorized Personnel Only</p>
      </div>
    </div>
  );
};

