"use client";
import React, { useEffect, useState } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { maskCpf, maskPhones, cleanPhone } from "@/utils/conversoes";
import { Label } from "@/components/ui/label";
import { Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import LoadingScreenInterno from "@/components/loadingInterno";
import LoadingScreenModal from "@/components/loadingModal";

interface ModalEdicaoProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (updatedUser: any) => void;
    title: string;
    userId: string;
}

export default function ModalEdicaoUsuario({
    open,
    onClose,
    onConfirm,
    title,
    userId,
}: ModalEdicaoProps) {
    const [loading, setLoading] = useState(false);
    const [editedUser, setEditedUser] = useState({
        nome: "",
        cpf: "",
        email: "",
        telefone: "",
        endereco: {
            rua: "",
            numero: "",
            complemento: "",
            bairro: "",
        },
    });

    useEffect(() => {
        if (open && userId) {
            fetchUser(userId);
        }
    }, [open, userId]);

    const fetchUser = async (id: string) => {
        if (!id) return;
        try {
            setLoading(true);
            const response = await fetch(`/api/usuario/${id}`);
            const data = await response.json();
            setEditedUser(data);
        } catch (error) {
            console.error("Erro ao buscar os dados do usuário:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;

        if (["rua", "numero", "complemento", "bairro"].includes(name)) {
            // Atualizar apenas o campo dentro de 'endereco'
            setEditedUser({
                ...editedUser,
                endereco: {
                    ...editedUser.endereco,
                    [name]: value,
                },
            });
        } else {
            // Atualizar outros campos fora de 'endereco'
            setEditedUser({
                ...editedUser,
                [name]: value,
            });
        }
    };


    const handleConfirm = () => {
        onConfirm({ 
            ...editedUser, 
            telefone: cleanPhone(editedUser.telefone) // Limpar telefone antes de enviar
        });
    };


    return (
        <AlertDialog open={open} onOpenChange={onClose}>
            <AlertDialogContent className="max-w-[92%] sm:max-w-3xl">
                <AlertDialogHeader>

                    <AlertDialogTitle>{!loading && title}</AlertDialogTitle>
                </AlertDialogHeader>
                {loading ?
                    <div className="flex flex-row justify-center">
                        <LoadingScreenModal />
                    </div>
                    : (
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col sm:flex-row gap-3 justify-between">
                                <div className="flex flex-col w-full sm:w-1/2 gap-1">
                                    <Label>Nome</Label>
                                    <Input
                                        className="text-black"
                                        name="nome"
                                        value={editedUser.nome || ""}
                                        onChange={handleInputChange}
                                        placeholder="José da Silva"
                                    />

                                </div>
                                <div className="flex flex-col w-full sm:w-1/2 gap-1">
                                    <Label>CPF</Label>
                                    <Input
                                        className="text-black"
                                        name="cpf"
                                        value={maskCpf(editedUser.cpf || "") || ""}
                                        onChange={handleInputChange}
                                        placeholder="999.999.999-99"
                                    />
                                </div>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-3 justify-between">
                                <div className="flex flex-col w-full sm:w-1/2 gap-1">
                                    <Label>E-mail</Label>
                                    <Input
                                        className="text-black"
                                        name="email"
                                        value={editedUser.email || ""}
                                        onChange={handleInputChange}
                                        placeholder="Ex: jose@gmailcom"
                                    />
                                </div>
                                <div className="flex flex-col w-full sm:w-1/2 gap-1">
                                    <Label>Telefone</Label>
                                    <Input
                                        className="text-black"
                                        name="telefone"
                                        value={maskPhones(editedUser.telefone || "") || ""}
                                        onChange={handleInputChange}
                                        placeholder="Ex: (99) 99999-9999"
                                    />
                                </div>
                            </div>
                            <div className="flex flex-col gap-1">
                                <Label className="font-semibold mb-5">Endereço</Label>
                                <div className="flex flex-col sm:flex-row  gap-3 items-end">
                                    <div className="flex flex-col w-full gap-1">
                                        <Label>Rua</Label>
                                        <Input
                                            className="text-black"
                                            name="rua"
                                            value={editedUser.endereco.rua || ""}
                                            onChange={handleInputChange}
                                            placeholder="Rua"
                                        />
                                    </div>
                                    <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                        <Label>Número</Label>
                                        <Input
                                            className="text-black"
                                            name="numero"
                                            value={editedUser.endereco.numero || ""}
                                            onChange={handleInputChange}
                                            placeholder="Número"
                                        />
                                    </div>
                                    <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                        <Label>Complemento</Label>
                                        <Input
                                            className="text-black"
                                            name="complemento"
                                            value={editedUser.endereco.complemento || ""}
                                            onChange={handleInputChange}
                                            placeholder="Complemento"
                                        />
                                    </div>
                                    <div className="flex flex-col w-full sm:w-2/4 gap-1">
                                        <Label>Bairro</Label>
                                        <Input
                                            className="text-black"
                                            name="bairro"
                                            value={editedUser.endereco.bairro || ""}
                                            onChange={handleInputChange}
                                            placeholder="Bairro"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                <AlertDialogFooter>
                    {!loading && (
                        <>
                            <AlertDialogCancel onClick={onClose}>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleConfirm}>Confirmar</AlertDialogAction>
                        </>
                    )}
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}