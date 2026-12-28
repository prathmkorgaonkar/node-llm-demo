import { createContext, useContext, useState, type ReactNode, } from "react";

import { loginUser } from "../services/auth.service";

interface User {
    id: string;
    email: string;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [token, setToken] = useState<string | null>(() => {
        return localStorage.getItem("accessToken");
    });

    const [user, setUser] = useState<User | null>(() => {
        const savedUser = localStorage.getItem("user");

        if (!savedUser) return null;

        try {
            return JSON.parse(savedUser) as User;
        } catch {
            localStorage.removeItem("accessToken");
            localStorage.removeItem("user");
            return null;
        }
    });

    const [loading] = useState(false);

    const login = async (email: string, password: string) => {
        const response = await loginUser({ email, password });

        localStorage.setItem("accessToken", response.token);
        localStorage.setItem("user", JSON.stringify(response.user));

        setToken(response.token);
        setUser(response.user);
    };

    const logout = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");

        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isAuthenticated: Boolean(token),
                loading,
                login,
                logout,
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
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}