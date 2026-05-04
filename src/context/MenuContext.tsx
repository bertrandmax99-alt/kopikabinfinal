import React, { createContext, useContext, useState, useEffect } from "react";
import { collection, onSnapshot, doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

export interface MenuItem {
  id: string;
  name: string;
  price: string;
  cat: string;
  power: string;
  desc: string;
  imageUrl?: string;
  stockLevel?: number;
  minStockLevel?: number;
  updatedAt?: any;
}

export const DEFAULT_MENU: MenuItem[] = [
  { id: "01", name: "Kabin Signature", price: "28000", cat: "ICED_COFFEE", power: "90%", desc: "Cold brew, aren sugar, creamy oat milk." },
  { id: "02", name: "Dark Void Americano", price: "25000", cat: "BLACK_COFFEE", power: "100%", desc: "Double shot espresso straight from the abyss." },
  { id: "03", name: "Neon Matcha", price: "30000", cat: "NON_COFFEE", power: "60%", desc: "Kyoto matcha blended with vanilla sweet cream." },
  { id: "04", name: "Cyber Hazelnut", price: "32000", cat: "FLAVORED", power: "75%", desc: "Roasted hazelnut syrup with espresso base." },
  { id: "05", name: "Glitch Lychee Tea", price: "22000", cat: "REFRESHER", power: "40%", desc: "Black tea, fresh lychee, mint leaves." },
  { id: "06", name: "Caramel Overdrive", price: "35000", cat: "FLAVORED", power: "85%", desc: "Salted caramel ribbon over our signature latte." },
  { id: "07", name: "Plasma Velvet", price: "35000", cat: "NON_COFFEE", power: "10%", desc: "Red velvet choco blend with cream cheese." },
  { id: "08", name: "Quantum Nitro", price: "38000", cat: "BLACK_COFFEE", power: "110%", desc: "Nitrogen-infused cold brew. Maximum focus." },
];

interface MenuContextType {
  menuItems: MenuItem[];
  updateMenuItem: (id: string, updates: Partial<MenuItem>) => void;
  loading: boolean;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

export const MenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'inventory'),
      (snapshot) => {
        const items = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            price: data.price?.toString() || "0",
          } as MenuItem;
        });
        
        // Sort items by ID so they stay in order
        setMenuItems(items.sort((a, b) => a.id.localeCompare(b.id)));
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.GET, 'inventory');
      }
    );

    return () => unsubscribe();
  }, []);

  const updateMenuItem = async (id: string, updates: Partial<MenuItem>) => {
    try {
      const docRef = doc(db, 'inventory', id);
      await updateDoc(docRef, { ...updates, updatedAt: serverTimestamp() });
    } catch (err) {
      console.error("Failed to update menu item", err);
    }
  };

  return (
    <MenuContext.Provider value={{ menuItems, updateMenuItem, loading }}>
      {children}
    </MenuContext.Provider>
  );
};

export const useMenu = () => {
  const context = useContext(MenuContext);
  if (!context) throw new Error("useMenu must be used within a MenuProvider");
  return context;
};
