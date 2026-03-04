import { createContext, useContext, useState, ReactNode } from 'react';
import { UserRole } from '@/types/auth';

interface AuthContextType {
    userId: string | null;
    userRole: UserRole | null;
    token: string | null;
    storeId: string | null;
    storeName: string | null;
    login: (role: UserRole, token?: string, userId?: string) => void;
    setStoreContext: (id: string | null, name: string | null) => void;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [userId, setUserId] = useState<string | null>(() => {
        return localStorage.getItem('userId');
    });
    const [userRole, setUserRole] = useState<UserRole | null>(() => {
        return localStorage.getItem('userRole') as UserRole | null;
    });
    const [token, setToken] = useState<string | null>(() => {
        const stored = localStorage.getItem('authToken');
        // Clean up legacy demo token
        if (stored === 'demo-token') {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userRole');
            localStorage.removeItem('userId');
            localStorage.removeItem('storeId');
            localStorage.removeItem('storeName');
            return null;
        }
        return stored;
    });
    const [storeId, setStoreIdState] = useState<string | null>(() => localStorage.getItem('storeId'));
    const [storeName, setStoreNameState] = useState<string | null>(() => localStorage.getItem('storeName'));

    const login = (role: UserRole, authToken?: string, id?: string) => {
        setUserRole(role);
        setUserId(id || null);
        const tokenValue = authToken || '';
        setToken(tokenValue);
        localStorage.setItem('userRole', role);
        localStorage.setItem('authToken', tokenValue);
        if (id) localStorage.setItem('userId', id);
    };

    const setStoreContext = (id: string | null, name: string | null) => {
        setStoreIdState(id);
        setStoreNameState(name);
        if (id) localStorage.setItem('storeId', id);
        else localStorage.removeItem('storeId');

        if (name) localStorage.setItem('storeName', name);
        else localStorage.removeItem('storeName');
    };

    const logout = () => {
        setUserRole(null);
        setToken(null);
        setUserId(null);
        setStoreIdState(null);
        setStoreNameState(null);
        localStorage.removeItem('userRole');
        localStorage.removeItem('authToken');
        localStorage.removeItem('userId');
        localStorage.removeItem('storeId');
        localStorage.removeItem('storeName');
    };

    return (
        <AuthContext.Provider
            value={{
                userId,
                userRole,
                token,
                storeId,
                storeName,
                login,
                setStoreContext,
                logout,
                isAuthenticated: !!userRole,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
}
