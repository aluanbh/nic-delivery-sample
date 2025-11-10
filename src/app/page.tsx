"use client"; // Certifique-se de que o componente é um Client Component
import React, { useEffect, useState } from "react";
import { useRouter } from 'next/navigation';  // Importa o hook useRouter para redirecionamento
import LoadingScreen from '@/components/loading';  // Seu componente de loading

export default function Dashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();  // Instancia o useRouter

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);  // Altera o estado do loading após 2 segundos
      router.push('/login'); // Redireciona para a página de login após o tempo de loading
    }, 2000);

    return () => clearTimeout(timer); // Limpa o timer se o componente for desmontado
  }, [router]); // Dependência do router

  return (
    <>
      {isLoading ? (
        <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
          <LoadingScreen />
        </div>
      ) : null} {/* Não exibe o conteúdo se não estiver mais carregando */}
    </>
  );
}
