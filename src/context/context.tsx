"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

// Definindo o tipo para o usuário com base na estrutura fornecida
interface User {
    id: string;
    email: string;
    nome: string;
    cpf: string;
    telefone: string;
    tipo: "ADMINISTRADOR" | "USUÁRIO" | "ENTREGADOR"; // Você pode adicionar mais tipos conforme necessário
    iat: number; // Data de criação do token
    exp: number; // Data de expiração do token
}

// Definindo o tipo para o contexto
interface AppContextType {
    user: User | null;
    setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

// Criando o contexto
const AppContext = createContext<AppContextType | undefined>(undefined);

// Criando o provedor do contexto
export const AppWrapper = ({ children }: { children: React.ReactNode }) => {
    // Estado do usuário, inicializado com null
    const [user, setUser] = useState<User | null>(null);

    // Efeito para sincronizar com o localStorage
    useEffect(() => {
        // Carregar o usuário do localStorage, se existir
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
    }, []); // Executa apenas na montagem do componente

    // Efeito para salvar o usuário no localStorage sempre que ele for atualizado
    useEffect(() => {
        if (user) {
            localStorage.setItem("user", JSON.stringify(user));
        } else {
            localStorage.removeItem("user"); // Remove do localStorage se o usuário for null
        }
    }, [user]);

    return (
        <AppContext.Provider value={{ user, setUser }}>
            {children}
        </AppContext.Provider>
    );
};

// Hook para acessar o contexto
export const useAppContext = (): AppContextType => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error("useAppContext must be used within an AppWrapper");
    }
    return context;
};
