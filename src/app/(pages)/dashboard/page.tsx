'use client';

import LoadingScreenInterno from "@/components/loadingInterno";
import { useAppContext } from "@/context/context";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";

const DashboardPage = () => {
    const router = useRouter();
    const { user } = useAppContext();
    const [loading, setLoading] = useState(true);

    interface DashboardData {
        totalVendas: number;
        totalCartao: number;
        totalDinheiro: number;
        totalPix: number;
        totalCortesia: number;
        vendasPorMetodoPagamento: { formaPagamento: string; _count: { _all: number } }[];
        produtosMaisVendidos: { produtoId: string; produto: { nome: string }; _sum: { quantidade: number } }[];
        clientesTop: { usuarioId: string; usuario: { nome: string; telefone: string }; _sum: { valorTotal: number } }[];
        pedidosCancelados: number;
        entradas: number;
        saidas: number;
    }

    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [startDate, setStartDate] = useState<string>("");
    const [endDate, setEndDate] = useState<string>("");

    const formatDate = (date: string) => {
        return format(new Date(date + "T00:00:00"), "dd/MM/yyyy");
    };

    const fetchDashboardData = async (startDateParam?: string, endDateParam?: string) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();

            if (startDateParam && endDateParam) {
                params.append("startDate", startDateParam);
                params.append("endDate", endDateParam);
            }

            const queryString = params.toString();
            const url = `/api/dashboard${queryString ? `?${queryString}` : ""}`;

            const response = await fetch(url);
            const data = await response.json();

            setDashboardData(data);
        } catch (error) {
            console.error("Erro ao buscar os dados:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleFilter = () => {
        if (startDate && endDate) {
            fetchDashboardData(startDate, endDate);
        } else {
            alert("Por favor, selecione ambas as datas.");
        }
    };

    useEffect(() => {
        // Define a data de hoje no formato 'YYYY-MM-DD'
        const today = new Date().toISOString().split('T')[0];
        setEndDate(today); // Define o endDate com a data de hoje
        fetchDashboardData(); // Carrega dados consolidados inicialmente
    }, []);

    const handleClearFilters = () => {
        setStartDate("");
        setEndDate("");
        fetchDashboardData(); // Chamada para dados consolidados
    };

    useEffect(() => {
        fetchDashboardData(); // Carrega dados consolidados inicialmente
    }, []);

    if (loading) {
        return <LoadingScreenInterno />;
    }

    if (!dashboardData) {
        return <div>Erro ao carregar os dados.</div>;
    }

    const formatCurrency = (value: any) => {
        return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
    };

    return (
        <div className="p-4">
            <div className="flex flex-row justify-between items-center mb-4">
                <h1 className="text-2xl font-bold">Dashboard</h1>
                <div className="flex items-center space-x-2">
                    {(startDate || endDate) && (
                        <Button onClick={handleClearFilters} className="flex items-center">
                            <Eraser className="mr-1" /> Limpar
                        </Button>
                    )}
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="border rounded px-2 py-1"
                        aria-label="Data inicial"
                        placeholder="Data inicial"
                        title="Data inicial"
                    />
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="border rounded px-2 py-1"
                        aria-label="Data final"
                        placeholder="Data final"
                        title="Data final"
                    />
                    <Button onClick={handleFilter} className="flex items-center">
                        <CalendarIcon className="mr-1" /> Filtrar
                    </Button>
                </div>
            </div>

            {(!startDate || !endDate) && <p>Mostrando dados do mês vigente.</p>}
            {startDate && endDate && (
                <p>Mostrando dados de {formatDate(startDate)} até {formatDate(endDate)}.</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-white rounded p-4 shadow">
                    <div className="flex flex-row justify-between items-center">
                        <h2 className="text-lg font-semibold mb-2">Total de Vendas</h2>
                        <p className="text-xl">{formatCurrency(dashboardData.totalVendas)}</p>
                    </div>
                    <div className="flex flex-row justify-between items-center">
                        <p className="text-sm">Cartão</p>
                        <p className="text-sm">{formatCurrency(dashboardData.totalCartao)}</p>
                    </div>
                    <div className="flex flex-row justify-between items-center">
                        <p className="text-sm">Dinheiro</p>
                        <p className="text-sm">{formatCurrency(dashboardData.totalDinheiro)}</p>
                    </div>
                    <div className="flex flex-row justify-between items-center">
                        <p className="text-sm">Pix</p>
                        <p className="text-sm">{formatCurrency(dashboardData.totalPix)}</p>
                    </div>
                    <div className="flex flex-row justify-between items-center">
                        <p className="text-sm">Cortesia</p>
                        <p className="text-sm">{formatCurrency(dashboardData.totalCortesia)}</p>
                    </div>
                </div>

                <div className="bg-white rounded p-4 shadow">
                    <h2 className="text-lg font-semibold mb-2">Controle de Caixa</h2>
                    <div className="flex flex-row justify-between items-center">
                        <p className="text-sm">Entradas</p>
                        <p className="text-sm">{formatCurrency(dashboardData.entradas)}</p>
                    </div>
                    <div className="flex flex-row justify-between items-center">
                        <p className="text-sm">Saídas</p>
                        <p className="text-sm">{formatCurrency(dashboardData.saidas)}</p>
                    </div>
                    <div className="flex flex-row justify-between items-center">
                        <p className="text-sm">Lucro</p>
                        <p className={`text-sm ${dashboardData.entradas - dashboardData.saidas < 0 ? 'text-red-500' : ''}`}>
                            {formatCurrency(dashboardData.entradas - dashboardData.saidas)}
                        </p>
                    </div>
                </div>

                <div className="bg-white rounded p-4 shadow">
                    <h2 className="text-lg font-semibold mb-2">Métodos de Pagamento</h2>
                    <ul>
                        {dashboardData.vendasPorMetodoPagamento?.length > 0 ? (
                            dashboardData.vendasPorMetodoPagamento.map((metodo) => (
                                <li key={metodo.formaPagamento}>
                                    {metodo.formaPagamento}: {metodo._count._all}
                                </li>
                            ))
                        ) : (
                            <li>Nenhum dado disponível</li>
                        )}
                    </ul>
                </div>

                <div className="bg-white rounded p-4 shadow">
                    <h2 className="text-lg font-semibold mb-2">Produtos Mais Vendidos</h2>
                    <ol>
                        {dashboardData.produtosMaisVendidos?.length > 0 ? (
                            dashboardData.produtosMaisVendidos.map((produto) => (
                                <li key={produto.produtoId}>
                                    {produto.produto.nome}: {produto._sum.quantidade}
                                </li>
                            ))
                        ) : (
                            <li>Nenhum dado disponível</li>
                        )}
                    </ol>
                </div>

                <div className="bg-white rounded p-4 shadow md:col-span-1 lg:col-span-2">
                    <h2 className="text-lg font-semibold mb-2">Clientes Top</h2>
                    <table className="w-full">
                        <thead>
                            <tr>
                                <th className="text-left">Nome</th>
                                <th className="text-left">Telefone</th>
                                <th className="text-left">Valor Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dashboardData.clientesTop.map((cliente) => (
                                <tr key={cliente.usuarioId}>
                                    <td>{cliente.usuario.nome}</td>
                                    <td>{cliente.usuario.telefone}</td>
                                    <td>{formatCurrency(cliente._sum.valorTotal)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {dashboardData.pedidosCancelados > 0 && (
                    <div
                        className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative"
                        role="alert"
                    >
                        <strong className="font-bold">Atenção!</strong>
                        <span className="block sm:inline">
                            {dashboardData.pedidosCancelados} pedidos foram cancelados neste período.
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DashboardPage;