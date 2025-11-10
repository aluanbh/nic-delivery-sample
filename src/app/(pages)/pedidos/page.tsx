//modificar a tabela para guardar id do entregador, ter uma funcao para dizer que o entregador saiu para entrega

'use client';
import TableCustom from "@/components/tableCustom";
import { maskDateWithoutHour, maskMoney, maskPhones, tipoPagamento, tipoStatus, unmaskMoney } from "@/utils/conversoes";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import LoadingScreenInterno from "@/components/loadingInterno";
import ModalEdicaoPedido from "@/components/modals/modalEdicaoPedido";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

const PedidosPage = () => {
    const [invoices, setInvoices] = useState<any[]>([]);
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
    const [loading, setLoading] = useState(true);
    const [openModalEdicao, setOpenModalEdicao] = useState(false);
    const [selectedRow, setSelectedRow] = useState<string | null>(null);
    const [dataEntrega, setDataEntrega] = useState<string>("");
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());


    const fetchPedidos = async () => {
        try {
            setLoading(true);
            // Construção dinâmica da URL
            const url = dataEntrega ? `/api/pedido?dataEntrega=${encodeURIComponent(dataEntrega)}` : '/api/pedido';
            const response = await fetch(url);
            const data = await response.json();
            setInvoices(data);
        } catch (error) {
            console.error("Erro ao buscar os dados:", error);
            toast.error("Erro ao buscar os pedidos.");
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchPedidos();
    }, []);

    //se alterar a dataEntrega, refaz a busca
    useEffect(() => {
        fetchPedidos();
    }, [dataEntrega]);
    const columns = ["Número", "Data", "Cliente", "Telefone", "Valor", "Status"];

    const rows = invoices.map(invoice => ({
        Número: invoice.id,
        Data: maskDateWithoutHour(invoice?.dataPedido || ""),
        Cliente: invoice?.usuario.nome,
        Valor: maskMoney(invoice?.valorTotal || ""),
        Telefone: maskPhones(invoice?.usuario.telefone),
        Status: tipoStatus(invoice?.status || ""),
        id: invoice.id,
        observacao: invoice.observacao,
        description: invoice.observacao
            ? invoice.observacao + " - " + invoice.usuario.nome + " - " + tipoPagamento(invoice?.formaPagamento || "") + " - " + invoice.endereco.bairro
            : invoice.usuario.nome + " - " + tipoPagamento(invoice?.formaPagamento || "") + " - " + invoice.endereco.bairro, usuarioId: invoice.usuarioId,
        status: invoice.status,
        itens: invoice.itens,
        endereco: invoice.endereco.rua + ", " + invoice.endereco.numero + " - " + invoice.endereco.complemento + " - " + invoice.endereco.bairro,
        enderecoId: invoice.enderecoId,
        dataSaida: invoice.dataSaida,
        formaPagamento: invoice.formaPagamento,
        pago: invoice.pago,
    }));

    //funcao para criar transacao de entrada no caixa referente ao pedido
    const createTransacaoEntrada = async (pedido: any) => {
        console.log('chegou aqui');
        if (!pedido) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
            return;
        }
        setLoading(true);
        const now = new Date();

        try {
            // Verificar se já existe uma transação para este pedido
            const existingTransactionResponse = await axios.get(`/api/transacao/pedidoId/${pedido.id}`);
            const existingTransaction = existingTransactionResponse.data;

            if (existingTransaction && existingTransaction.length > 0) {
                // Já existe transação, apenas exibir mensagem de status atualizado
                toast.success("Status do pedido atualizado com sucesso!");
                setLoading(false);
                return;
            }
        } catch (error) {
            // Se der erro 404 ou similar, significa que não existe transação, então podemos criar
            console.log('Nenhuma transação existente encontrada, criando nova...');
        }

        const transaction = {
            pedidoId: pedido.id,
            descricao: "Pedido " + pedido.id,
            valor: unmaskMoney(pedido.Valor),
            tipo: pedido.formaPagamento == "CORTESIA" ? "CORTESIA" : "ENTRADA",
            formaPagamento: pedido.formaPagamento,
            observacao: pedido.itens.map((item: any) => `${item.quantidade}x - ${item.produto.nome} - ${maskMoney(item.valorUnitario)}`).join(" - "),
            data: new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
            caixaId: 1,
        };

        try {
            await axios.post(`/api/transacao`, transaction);
            toast.success("Pedido alterado para ENTREGUE com sucesso!");
        } catch (error) {
            toast.error("Erro ao criar transação de entrada. Tente novamente.");
        }
        finally {
            setLoading(false);
        }
    }

    const deleteTransactionByPedidoId = async (pedidoId: string) => {
        try {
            // Monta a URL da API
            const url = `/api/transacao/pedidoId/${pedidoId}`;

            // Faz a requisição PUT para a rota
            const response = await axios.put(url);

            // Retorna a resposta caso necessário
            return response.data;
        } catch (error: any) {
            // Se a transação não for encontrada, não é um erro crítico
            if (error.response?.status === 404) {
                console.log(`Nenhuma transação encontrada para o pedido ${pedidoId}`);
                return { message: 'Nenhuma transação encontrada para excluir' };
            }
            
            console.error('Erro ao excluir transação:', error.response?.data || error.message);
            throw new Error(error.response?.data?.error || 'Erro ao excluir transação');
        }
    }

    let actions = [
        {
            label: "Sumário",
            onClick: (row: any) => {
                setSelectedRow(row.id);
                setOpenModalEdicao(true);
            }
        },
        {
            label: "Detalhar",
            onClick: (row: any, index: number) => {
                toggleRowExpansion(index);
            }
        },
        {
            label: "Status pendente",
            onClick: async (row: any) => {
                console.log('chegou aqui', row.status);
                try {
                    if (row.status == "ENTREGUE") {
                        await deleteTransactionByPedidoId(row.id);
                    }
                    handleChangeStatus(row.id, "PENDENTE");
                } catch (error) {
                    console.error('Erro ao alterar status para pendente:', error);
                    toast.error('Erro ao alterar status do pedido');
                }
            }
        },
        {
            label: "Status em preparo",
            onClick: async (row: any) => {
                try {
                    if (row.status == "ENTREGUE") {
                        await deleteTransactionByPedidoId(row.id);
                    }
                    handleChangeStatus(row.id, "EM_PREPARO");
                } catch (error) {
                    console.error('Erro ao alterar status para em preparo:', error);
                    toast.error('Erro ao alterar status do pedido');
                }
            }
        },
        {
            label: "Status em entrega",
            onClick: async (row: any) => {
                try {
                    if (row.status == "ENTREGUE") {
                        await deleteTransactionByPedidoId(row.id);
                    }
                    handleChangeStatus(row.id, "EM_ENTREGA");
                } catch (error) {
                    console.error('Erro ao alterar status para em entrega:', error);
                    toast.error('Erro ao alterar status do pedido');
                }
            }
        },
        {
            label: "Status entregue",
            onClick: (row: any) => {
                // Só cria transação se o status atual não for ENTREGUE
                if (row.status !== "ENTREGUE") {
                    createTransacaoEntrada(row);
                }
                handleChangeStatus(row.id, "ENTREGUE");
            }
        },
        {
            label: "Status cancelado",
            onClick: async (row: any) => {
                try {
                    if (row.status == "ENTREGUE") {
                        await deleteTransactionByPedidoId(row.id);
                    }
                    handleChangeStatus(row.id, "CANCELADO");
                } catch (error) {
                    console.error('Erro ao alterar status para cancelado:', error);
                    toast.error('Erro ao alterar status do pedido');
                }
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

    const handleChangeStatus = async (id: number, status: string) => {
        if (!id || !status) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
            return;
        }
        setLoading(true);

        try {
            await axios.put(`/api/pedido/${id}`, {
                status,
                pago: true
            });
            fetchPedidos();
        } catch (error) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
        } finally {
            setLoading(false);
        }
    }




    const handleEdit = async (updatedInvoice: any) => {
        if (!updatedInvoice || !updatedInvoice.id) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
            return;
        }
        setLoading(true);
        try {
            await axios.put(`/api/pedido/${updatedInvoice.id}`, updatedInvoice);
            fetchPedidos();
            setOpenModalEdicao(false);
            toast.success("Pedido atualizado com sucesso!");
        } catch (error) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
        }
        finally {
            setLoading(false);
        }
    }

    const handleSelectionChange = (newSelectedRows: Set<number>) => {
        // Se o botão Selecionar foi clicado e não estamos em modo de seleção, ativar
        if (!selectionMode && newSelectedRows.size === 0) {
            setSelectionMode(true);
        } else if (newSelectedRows.size === 0 && selectionMode) {
            // Se estamos em modo de seleção e o Set está vazio, desativar o modo de seleção
            setSelectionMode(false);
        } else if (newSelectedRows.size > 0 && !selectionMode) {
            setSelectionMode(true);
        }
        setSelectedRows(newSelectedRows);
    };



    if (loading) {
        return <LoadingScreenInterno />;
    }

    return (
        <>
            <div className="p-4">
                <div className="flex flex-row justify-between mb-4">
                    <h1 className="text-2xl font-bold mb-4">Pedidos</h1>
                    <div className="flex flex-row gap-1 items-center">
                        <Label className="whitespace-nowrap">Data de Entrega</Label>
                        <Button variant="ghost" className="mx-2 h-8 w-8 p-0" onClick={() => setDataEntrega("")} disabled={dataEntrega == ""}>
                            <RefreshCcw className={`${dataEntrega != "" ? "h-5 w-5 text-red-500" : "h-5 w-5 text-gray-300 cursor-not-allowed"}`} />
                        </Button>
                        <Input
                            type="date"
                            value={dataEntrega}
                            onChange={(e) => setDataEntrega(e.target.value)}
                        />
                    </div>
                </div>
                <div className="mt-4">
                    <TableCustom
                        exportData
                        printerPedidos
                        enableSelection
                        columns={columns}
                        rows={rows}
                        actions={actions}
                        expandedRows={expandedRows}
                        selectionMode={selectionMode}
                        selectedRows={selectedRows}
                        onSelectionChange={handleSelectionChange}
                    />
                </div>
            </div>
            <ModalEdicaoPedido
                open={openModalEdicao}
                pedidoId={selectedRow || ""}
                onClose={() => setOpenModalEdicao(false)}
                onConfirm={(updatedInvoice) => handleEdit(updatedInvoice)}
                title="Sumário do Pedido" />
        </>
    );
};

export default PedidosPage;
