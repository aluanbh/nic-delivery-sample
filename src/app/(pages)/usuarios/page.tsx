'use client';
import ModalExclusao from "@/components/modals/modalExclusao";
import TableCustom from "@/components/tableCustom";
import { maskPhones, tipoUsuario } from "@/utils/conversoes";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import ModalEdicaoUsuario from "@/components/modals/modalEdicaoUsuario";
import LoadingScreenInterno from "@/components/loadingInterno";
import ModalRegistroUsuario from "@/components/modals/modalRegistroUsuario";

const UsuariosPage = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
    const [loading, setLoading] = useState(true);
    const [openModalExclusao, setOpenModalExclusao] = useState(false);
    const [openModalEdicao, setOpenModalEdicao] = useState(false);
    const [openModalRegistro, setOpenModalRegistro] = useState(false);
    const [selectedRow, setSelectedRow] = useState<string | null>(null);
    const [selectedUser, setSelectedUser] = useState<any | null>(null);
    const [userEdit, setUserEdit] = useState<any | null>(null);

    const formatPhone = (phone: string) => {
        return phone.replace(/\D/g, '');
    }

    const fetchUsers = async () => {
        try {
            const response = await fetch('/api/usuario');
            const data = await response.json();
            setUsers(data);
            setLoading(false);
        } catch (error) {
            console.error("Erro ao buscar os dados:", error);
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedRow) {
            console.error("Nenhum usuário selecionado para exclusão");
            return;
        }
        try {
            setLoading(true);
            // Usar axios para fazer a requisição
            console.log("Excluindo usuário com ID:", selectedRow);  // Log para depuração
            const status = false; // Definir o status de exclusão
            await axios.put(`/api/usuario/${selectedRow}`, { status });  // Enviar o ID e o status
            fetchUsers(); // Recarregar a lista de usuários
            setOpenModalExclusao(false); // Fechar o modal após a exclusão
            toast.success("Usuário excluído com sucesso!");  // Exibir um toast de sucesso
        } catch (error: any) {
            console.error("Erro ao excluir o usuário:", error);
            console.error("Dados do erro:", {
                status: error?.response?.status,
                data: error?.response?.data,
                message: error?.message
            });
            const errorMessage = error?.response?.data?.error || error?.message || "Ocorreu um erro ao excluir o usuário. Tente novamente mais tarde.";
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);


    const columns = ["Nome", "Telefone", "Tipo"]; // Ajuste as colunas conforme necessário

    const rows = users.map(user => ({
        Nome: user.nome,
        Telefone: maskPhones(user.telefone || ""),  // Caso tenha um campo de telefone
        Tipo: tipoUsuario(user.tipo || ""),  // Caso tenha um campo de tipo
        id: user.id,  // Adicionar o ID do usuário
        description: user.id,  // Caso tenha uma descrição ou outro campo
    }));

    let actions = [
        {
            label: "Editar",
            onClick: (row: any) => {
                setSelectedRow(row.id); // Passar o ID diretamente
                setSelectedUser(users.find(user => user.id === row.id));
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

    const handleEdit = async (updatedUser: any) => {
        if (!updatedUser || !updatedUser.id) {
            console.error("Usuário inválido:", updatedUser);
            return;
        }
        setLoading(true);

        updatedUser.telefone = formatPhone(updatedUser.telefone);
        try {
            // Usar axios para fazer a requisição
            console.log("Atualizando usuário com ID:", updatedUser.id);  // Log para depuração
            await axios.put(`/api/usuario/${updatedUser.id}`, updatedUser);  // Enviar o usuário atualizado
            fetchUsers(); // Recarregar a lista de usuários
            setOpenModalEdicao(false); // Fechar o modal após a atualização
            toast.success("Usuário atualizado com sucesso!");  // Exibir um toast de sucesso
        } catch (error: any) {
            console.error("Erro ao atualizar o usuário:", error);
            console.error("Dados do erro:", {
                status: error?.response?.status,
                data: error?.response?.data,
                message: error?.message
            });
            const errorMessage = error?.response?.data?.error || error?.message || "Ocorreu um erro ao atualizar o usuário. Tente novamente mais tarde.";
            toast.error(errorMessage);
        }
        finally {
            setLoading(false);
        }
    }

    const handleCreate = async (newUser: any) => {
        if (!newUser) {
            toast.error("Ocorreu um erro em nosso sistema. Tente novamente mais tarde.");
            return;
        }
        setLoading(true);

        newUser.telefone = formatPhone(newUser.telefone);
        try {
            // Usar axios para fazer a requisição
            await axios.post(`/api/usuario`, newUser);  // Enviar o novo usuário
            fetchUsers(); // Recarregar a lista de usuários
            setOpenModalRegistro(false); // Fechar o modal após a criação
            toast.success("Usuário criado com sucesso!");  // Exibir um toast de sucesso
        } catch (error: any) {
            console.error("Erro ao criar o usuário:", error);
            console.error("Dados do erro:", {
                status: error?.response?.status,
                data: error?.response?.data,
                message: error?.message
            });
            const errorMessage = error?.response?.data?.error || error?.message || "Ocorreu um erro ao criar o usuário. Tente novamente mais tarde.";
            toast.error(errorMessage);
            // Não fechar o modal nem recarregar a lista em caso de erro
        }
        finally {
            setLoading(false);
        }
    }

    if (loading) {
        return <LoadingScreenInterno />;
    }

    return (
        <>
            <div className="p-4">
                <h1 className="text-2xl font-bold">Usuários</h1>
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
                title="Excluir usuário"
                description="Deseja realmente excluir este usuário?" />
            <ModalEdicaoUsuario
                userId={selectedUser?.id || null}
                open={openModalEdicao}
                onClose={() => setOpenModalEdicao(false)}
                onConfirm={(updatedUser) => handleEdit(updatedUser)} // Usar a função handleEdit
                title="Editar usuário" />
            <ModalRegistroUsuario
                open={openModalRegistro}
                onClose={() => {
                    setOpenModalRegistro(false);
                }}
                onConfirm={(newUser) => handleCreate(newUser)} // Usar a função handleCreate
                title="Registrar usuário" />
        </>
    );
};

export default UsuariosPage;
