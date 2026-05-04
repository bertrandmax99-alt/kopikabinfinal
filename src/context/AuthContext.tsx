import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  // Not throwing Error here to prevent full app crash, allowing error states in UI
}

export interface UserRole {
  role: 'admin' | 'kurir' | null;
  name: string;
  status: string;
}

interface AuthContextType {
  user: User | null;
  userData: UserRole | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, userData: null, loading: true });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          let userDoc;
          try {
            userDoc = await getDoc(userDocRef);
          } catch (e) {
            handleFirestoreError(e, OperationType.GET, `users/${currentUser.uid}`);
            setUserData(null);
            setLoading(false);
            return;
          }
          
          if (userDoc.exists()) {
            const data = userDoc.data() as UserRole;
            
            // Override strictly
            if (currentUser.email === 'bertrand.max.99@gmail.com' && data.role === 'admin') {
              try {
                await setDoc(userDocRef, { ...data, role: 'kurir' });
              } catch (e) {
                handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.uid}`);
              }
              setUserData({ ...data, role: 'kurir' });
            } else {
              setUserData(data);
            }
          } else {
            if (currentUser.email === 'cuansite@gmail.com') {
               const newAdmin: any = {
                 email: currentUser.email,
                 role: 'admin',
                 name: currentUser.displayName || 'System Admin',
                 createdAt: serverTimestamp(),
                 status: 'active'
               };
               try {
                 await setDoc(userDocRef, newAdmin);
               } catch (e) {
                 handleFirestoreError(e, OperationType.CREATE, `users/${currentUser.uid} (admin)`);
               }
               setUserData({ role: 'admin', name: newAdmin.name, status: 'active' } as UserRole);
            } else if (currentUser.email === 'bertrand.max.99@gmail.com') {
               const newKurir: any = {
                 email: currentUser.email,
                 role: 'kurir',
                 name: currentUser.displayName || 'Bertrand Max',
                 createdAt: serverTimestamp(),
                 status: 'active'
               };
               try {
                 await setDoc(userDocRef, newKurir);
               } catch (e) {
                 handleFirestoreError(e, OperationType.CREATE, `users/${currentUser.uid} (kurir)`);
               }
               setUserData({ role: 'kurir', name: newKurir.name, status: 'active' } as UserRole);
            } else {
               setUserData({ role: null, name: currentUser.email || 'Unknown', status: 'missing' });
            }
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid} (unknown phase)`);
          setUserData(null);
        }
      } else {
        setUserData(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, userData, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
