'use client';
import ModalExclusao from "@/components/modals/modalExclusao";
import TableCustom from "@/components/tableCustom";
import { maskMoney } from "@/utils/conversoes";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import LoadingScreenInterno from "@/components/loadingInterno";
import ModalEdicaoProduto from "@/components/modals/modalEdicaoProduto";
import ModalRegistroProduto from "@/components/modals/modalRegistroProduto";

const ProdutosPage = () => {
    const [products, setProducts] = useState<any[]>([]);
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
    const [loading, setLoading] = useState(true);
    const [openModalExclusao, setOpenModalExclusao] = useState(false);
    const [openModalEdicao, setOpenModalEdicao] = useState(false);
    const [openModalRegistro, setOpenModalRegistro] = useState(false);
    const [selectedRow, setSelectedRow] = useState<string | null>(null);

    const fetchProdutos = async () => {
        try {
            const response = await fetch('/api/produto');
            const data = await response.json();
            setProducts(data);
            setLoading(false);
        } catch (error) {
            console.error("Erro ao buscar os dados:", error);
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchProdutos();
    }, []);


    const columns = ["Nome", "Valor", "Quantidade", "Status"];

    const rows = products.map(product => ({
        Nome: product.nome,
        Valor: maskMoney(product?.precoVenda || 0),
        Custo: maskMoney(product?.precoCusto || 0),
        Quantidade: product.quantidade,
        Status: product.status ? "Ativo" : "Inativo",
        id: product.id,
        description: product.descricao,
        status: product.status,
    }));

    let actions = [
        {
            label: "Editar",
            onClick: (row: any) => {
                setSelectedRow(row.id);
                setOpenModalEdicao(true);
            }
        },
        {
            label: "Detalhes",
            onClick: (row: any, index: number) => {
                toggleRowExpansion(index);
            }
        },
        {
            label: "Mudar status",
            onClick: (row: any) => {
                handleChangeStatus(row);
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



    const handleEdit = async (updatedProduct: any) => {
        if (!updatedProduct || !updatedProduct.id) {
            console.error("Produto inválido:", updatedProduct);
            return;
        }
        setLoading(true);
        try {
            console.log("Atualizando usuário com ID:", updatedProduct.id);
            await axios.put(`/api/produto/${updatedProduct.id}`, updatedProduct);
            fetchProdutos();
            setOpenModalEdicao(false);
            toast.success("Produto atualizado com sucesso!");
        } catch (error) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
        }
        finally {
            setLoading(false);
        }
    }

    const handleCreate = async (newUProduct: any) => {
        if (!newUProduct) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
            return;
        }
        setLoading(true);
        try {
            await axios.post(`/api/produto`, newUProduct);
            fetchProdutos();
            setOpenModalRegistro(false);
            toast.success("Produto criado com sucesso!");
        } catch (error: any) {
            if (error.status === 400) {
                toast.error(`Erro ao criar produto: ${error.response.data.error}. Campos faltando: ${error.response.data.missingFields.join(", ")}`);
            } else {
                toast.error("Erro ao criar produto. Tente novamente.");
            }
        }
        finally {
            setLoading(false);
        }
    }

    const handleChangeStatus = async (product: any) => {
        if (!product || !product.id) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
            return;
        }

        setLoading(true);

        try {
            const newStatus = !product.status;

            await axios.put(`/api/produto/${product.id}`, { status: newStatus });

            await fetchProdutos();

            toast.success("Status do produto alterado com sucesso!");
        } catch (error) {
            console.error("Erro ao alterar status do produto:", error);
            toast.error("Erro ao alterar o status do produto. Tente novamente.");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedRow) {
            console.error("Nenhum produto selecionado para exclusão");
            return;
        }
        try {
            setLoading(true);
            console.log("Excluindo produto com ID:", selectedRow);
            const data = {
                status: false,
                deletedAt: new Date()
            }
            await axios.put(`/api/produto/${selectedRow}`, data);
            setOpenModalExclusao(false);
            await fetchProdutos();
            toast.success("Usuário excluído com sucesso!");
        } catch (error) {
            toast.error("Você não pode excluir este produto, ele está vinculado a uma venda.");
        } finally {
            setLoading(false);
        }
    };


    if (loading) {
        return <LoadingScreenInterno />;
    }

    return (
        <>
            <div className="p-4">
                <h1 className="text-2xl font-bold">Produtos</h1>
                <div className="mt-4">
                    <TableCustom
                        addNewRecord={addNewRecord}
                        exportData
                        columns={columns}
                        rows={rows}
                        actions={actions}
                        expandedRows={expandedRows}
                    />
                </div>
            </div>
            <ModalExclusao
                open={openModalExclusao}
                onClose={() => setOpenModalExclusao(false)}
                onConfirm={handleDelete} // Usar a função handleDelete
                title="Excluir produto"
                description="Deseja realmente excluir este produto?" />
            <ModalRegistroProduto
                open={openModalRegistro}
                onClose={() => setOpenModalRegistro(false)}
                onConfirm={(newProduct) => handleCreate(newProduct)} // Usar a função handleCreate
                title="Registrar Produto" />
            <ModalEdicaoProduto
                open={openModalEdicao}
                productId={selectedRow || ""}
                onClose={() => setOpenModalEdicao(false)}
                onConfirm={(updatedProduct) => handleEdit(updatedProduct)}
                title="Editar produto" />
        </>
    );
};

export default ProdutosPage;
