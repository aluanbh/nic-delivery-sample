'use client';

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Card, CardContent, CardDescription, CardTitle, CardFooter, CardHeader } from "../ui/card";
import { useRef, useState } from "react";
import Logo from "@/assets/logo3.png";
import { useRouter } from "next/navigation";
import { useAppContext } from "@/context/context";

export function LoginForm() {
    const emailInputRef = useRef<HTMLInputElement>(null);
    const passwordInputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { setUser } = useAppContext();  // Acessa o setUser do contexto

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        setLoading(true);

        const email = emailInputRef.current?.value;
        const password = passwordInputRef.current?.value;

        if (!email || !password) {
            setError('Por favor, preencha todos os campos.');
            setLoading(false);
            return;
        }

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();
            const { userPayload } = data;

            if (userPayload) {
                setUser(userPayload);
                router.push('/dashboard');
            } else {
                setError('Erro ao autenticar. Verifique suas credenciais.');
            }
        } catch (error) {
            console.error('Erro ao fazer login:', error);
            setError('Erro ao conectar com o servidor. Tente novamente mais tarde.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col items-center justify-center h-screen w-full px-5 bg-gray-100">
            <div className="flex justify-center mb-4">
                <img src={Logo.src} alt="Logo" width={150} />
            </div>
            <Card className="w-full max-w-sm bg-white shadow-md">
                <CardHeader>
                    <CardTitle className="text-2xl font-semibold text-center text-orange-700">Login</CardTitle>
                    <CardDescription className="text-center text-gray-600">Entre com suas credenciais</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <Input ref={emailInputRef} id="email" type="email" placeholder="exemplo@gmail.com" required />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="password">Senha</Label>
                        <Input ref={passwordInputRef} id="password" type="password" placeholder="Sua senha" required />
                    </div>
                    {error && <p className="text-red-500 text-sm">{error}</p>}
                </CardContent>
                <CardFooter>
                    <Button className="w-full bg-orange-700 hover:bg-orange-600" type="submit" disabled={loading}>
                        {loading ? 'Carregando...' : 'Entrar'}
                    </Button>
                </CardFooter>
            </Card>
        </form>
    );
}
