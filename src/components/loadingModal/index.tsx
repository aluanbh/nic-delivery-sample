'use client';
import Logo from "@/assets/logo3.png";
import { Progress } from "@/components/ui/progress";
import { useEffect, useState } from "react";

const LoadingScreenModal = () => {
    // Inicializa o valor com 0
    const [value, setValue] = useState(0);

    useEffect(() => {
        const targetValue = 100;  // O valor alvo será 100
        const duration = 2000;  // Duração do carregamento (2 segundos)
        const intervalTime = 100;  // Tempo entre as atualizações (100ms)

        // Calcula quantas atualizações serão feitas
        const steps = duration / intervalTime;

        let currentStep = 0;

        const interval = setInterval(() => {
            if (currentStep < steps) {
                // Incrementa aleatoriamente até o valor máximo
                const randomIncrement = Math.floor(Math.random() * 10);  // Incremento aleatório
                setValue((prevValue) => Math.min(prevValue + randomIncrement, targetValue));
                currentStep++;
            } else {
                // Limpa o intervalo quando atingir o valor máximo
                clearInterval(interval);
            }
        }, intervalTime);

        return () => clearInterval(interval);  // Limpa o intervalo quando o componente for desmontado
    }, []);

    return (


        <div className="w-28 mt-2">
            <p className="text-center">Carregando...</p>
            <Progress value={value} />
        </div>

    );
};

export default LoadingScreenModal;
