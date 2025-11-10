'use client';
import ModalExclusao from "@/components/modals/modalExclusao";
import TableCustom from "@/components/tableCustom";
import { maskMoney } from "@/utils/conversoes";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import LoadingScreenInterno from "@/components/loadingInterno";
import { format } from "date-fns";
import ModalRegistroCaixa from "@/components/modals/modalRegistroCaixa";
import { Button } from "@/components/ui/button";
import { CalendarIcon, Eraser } from "lucide-react";

const CaixaPage = () => {
    const [caixa, setCaixa] = useState<any | null>(null);
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
    const [loading, setLoading] = useState(true);
    const [openModalExclusao, setOpenModalExclusao] = useState(false);
    const [openModalRegistro, setOpenModalRegistro] = useState(false);
    const [selectedRow, setSelectedRow] = useState<string | null>(null);
    const [entradas, setEntradas] = useState<number>(0);
    const [saidas, setSaidas] = useState<number>(0);
    const [cortesias, setCortesias] = useState<number>(0);
    const [startDate, setStartDate] = useState<string>("");
    const [endDate, setEndDate] = useState<string>("");
    const [tipoSelecionado, setTipoSelecionado] = useState<string>("");


    const fetchCaixa = async (startDateParam?: string, endDateParam?: string) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();

            if (startDateParam && endDateParam) {
                params.append("startDate", startDateParam);
                params.append("endDate", endDateParam);
            }

            const queryString = params.toString();
            const response = await fetch(`/api/caixa${queryString ? `?${queryString}` : ""}`);
            const data = await response.json();
            data.transacoes.sort((a: any, b: any) => b.id - a.id);
            let entradas = 0;
            let saidas = 0;
            let cortesias = 0;

            data.transacoes.forEach((transacao: any) => {
                const valorNumerico = parseFloat(transacao.valor); // Converte o valor para número
                if (isNaN(valorNumerico)) {
                    console.warn(`Valor inválido encontrado na transação: ${transacao.valor}`);
                    return;
                }

                if (transacao.tipo === "ENTRADA") {
                    entradas += valorNumerico;
                } else if (transacao.tipo === "SAIDA") {
                    saidas += valorNumerico;
                } else if (transacao.tipo === "CORTESIA") {
                    cortesias += valorNumerico;
                }
            });

            setEntradas(entradas);
            setSaidas(saidas);
            setCortesias(cortesias);
            setCaixa(data);
            setLoading(false);
        } catch (error) {
            console.error("Erro ao buscar os dados:", error);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCaixa();
    }, []);

    const handleClearFilters = () => {
        setStartDate("");
        setEndDate("");
        fetchCaixa();
    };

    const handleFilter = () => {
        if (startDate && endDate) {
            fetchCaixa(startDate, endDate);
        } else {
            alert("Por favor, selecione ambas as datas.");
        }
    };

    const formatDate = (date: string) => {
        return format(new Date(date), "dd/MM/yyyy");
    };


    const capitalizeFirstLetter = (string: string) => {
        return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
    }
    const columns = ["Data", "Motivo", "Valor", "Tipo"];

    const rows = caixa?.transacoes?.map((transacao: any) => ({
        id: transacao.id,
        Data: formatDate(transacao.data),
        Motivo: transacao.descricao,
        Valor: maskMoney(transacao.valor),
        Tipo: capitalizeFirstLetter(transacao.tipo),
        description: `${transacao.observacao || ""} - ${capitalizeFirstLetter(transacao.formaPagamento) || ""}`,
    }));

    let actions = [
        {
            label: "Detalhes",
            onClick: (row: any, index: number) => {
                toggleRowExpansion(index);
            }
        },
        {
            label: "Excluir",
            onClick: (row: any) => {
                setSelectedRow(row.id); // Passar o ID diretamente
                setOpenModalExclusao(true);
            }
        },
    ];

    const toggleRowExpansion = (index: number) => {
        setExpandedRows((prev) => {
            const newSet = new Set(prev);
            newSet.has(index) ? newSet.delete(index) : newSet.add(index);
            return newSet;
        });
    };

    const addNewRecord = () => {
        setOpenModalRegistro(true);
    };



    const handleCreate = async (newTransaction: any) => {
        if (!newTransaction) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
            return;
        }
        setLoading(true);
        try {
            await axios.post(`/api/transacao`, newTransaction);
            setOpenModalRegistro(false);
            toast.success("Transação criada com sucesso!");
        } catch (error: any) {
            if (error.status === 400) {
                toast.error(`Erro ao criar Transação: ${error.response.data.error}. Campos faltando: ${error.response.data.missingFields.join(", ")}`);
            } else {
                toast.error("Erro ao criar Transação. Tente novamente.");
            }
        }
        finally {
            fetchCaixa();
            setLoading(false);
        }
    }

    const handleDelete = async () => {
        if (!selectedRow) {
            console.log("Nenhuma transação selecionada para exclusão");
            return;
        }

        try {
            setLoading(true);

            // Define o valor de force conforme necessário
            const forceDelete = true; // Defina como true ou false, conforme o caso

            const response = await axios.put(`/api/transacao/${selectedRow}`, {
                id: selectedRow,
                // force: forceDelete
            });

            setOpenModalExclusao(false);
            toast.success("Transação excluída com sucesso!");
        } catch (error: any) {
            const errorMessage = error.response?.data?.error || "Erro ao excluir a transação.";
            toast.error(errorMessage);
        } finally {
            fetchCaixa(); // Atualiza a lista de transações
            setLoading(false);
        }
    };



    const filteredRows = rows?.filter((row: any) => {
        if (tipoSelecionado) {
            return row.Tipo.toUpperCase() === tipoSelecionado.toUpperCase();
        }
        return true; // Mostra todas as transações se nenhum tipo estiver selecionado.
    });


    if (loading) {
        return <LoadingScreenInterno />;
    }

    return (
        <>
            <div className="p-4">
                <div className="flex flex-row justify-between items-center ">
                    <h1 className="text-2xl font-bold">Controle de caixa</h1>
                    <div className="flex flex-col gap-1 items-end">
                        <div className="flex flex-row justify-between items-center mb-4">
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
                                />
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="border rounded px-2 py-1"
                                />
                                <Button onClick={handleFilter} className="flex items-center" disabled={!startDate || !endDate}>
                                    <CalendarIcon className="mr-1" /> Filtrar
                                </Button>
                            </div>
                        </div>
                        <div className="flex flex-row gap-4 items-center">
                            <span
                                className="font-bold cursor-pointer"
                                onClick={() => setTipoSelecionado("")} // Reseta o filtro de tipo.
                            >
                                Saldo: {maskMoney(caixa.saldo)}
                            </span>
                            <span
                                className={`text-green-700 cursor-pointer ${tipoSelecionado === "ENTRADA" ? "font-bold" : ""}`}
                                onClick={() => setTipoSelecionado("ENTRADA")}
                            >
                                Entradas: {maskMoney(entradas)}
                            </span>
                            <span
                                className={`text-red-700 cursor-pointer ${tipoSelecionado === "SAIDA" ? "font-bold" : ""}`}
                                onClick={() => setTipoSelecionado("SAIDA")}
                            >
                                Saídas: {maskMoney(saidas)}
                            </span>
                            <span
                                className={`text-blue-700 cursor-pointer ${tipoSelecionado === "CORTESIA" ? "font-bold" : ""}`}
                                onClick={() => setTipoSelecionado("CORTESIA")}
                            >
                                Cortesias: {maskMoney(cortesias)}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="mt-4">
                    <TableCustom
                        addNewRecord={addNewRecord}
                        exportData
                        columns={columns}
                        rows={filteredRows} // Use as transações filtradas.
                        actions={actions}
                        expandedRows={expandedRows}
                    />
                </div>
            </div>
            <ModalExclusao
                open={openModalExclusao}
                onClose={() => setOpenModalExclusao(false)}
                onConfirm={() => handleDelete()}
                title="Excluir transação"
                description="Deseja realmente excluir esta transação?"
            />
            <ModalRegistroCaixa
                open={openModalRegistro}
                onClose={() => setOpenModalRegistro(false)}
                onConfirm={(newTransaction) => handleCreate(newTransaction)}
                title="Registrar Transação"
            />
        </>
    );
};

export default CaixaPage;