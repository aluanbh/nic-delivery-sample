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
import { Separator } from "@/components/ui/separator";

interface ModalRegistroProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (updatedUser: any) => void;
    title: string;
}

export default function ModalRegistroUsuario({
    open,
    onClose,
    onConfirm,
    title,
}: ModalRegistroProps) {
    const [loading, setLoading] = useState(false);
    const [editedUser, setEditedUser] = useState({
        nome: "",
        cpf: "",
        email: "",
        telefone: "",
        tipo: "CLIENTE",
        endereco: {
            rua: "",
            numero: "",
            complemento: "",
            bairro: "",
        },
    });


    useEffect(() => {
        if (open) {
            setEditedUser({
                nome: "",
                cpf: "",
                email: "",
                telefone: "",
                tipo: "CLIENTE",
                endereco: {
                    rua: "",
                    numero: "",
                    complemento: "",
                    bairro: "",
                },
            });
        }
    }, [open]);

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


    const handleConfirm = async () => {
        // Validar campos obrigatórios
        if (!editedUser.nome || !editedUser.telefone) {
            toast.error("Nome e telefone são obrigatórios");
            return;
        }

        // Verificar se o telefone já existe
        try {
            setLoading(true);
            
            // Normalizar o telefone removendo caracteres especiais
            const telefoneNormalizado = editedUser.telefone.replace(/[^0-9]/g, '');
            console.log('Validando telefone:', telefoneNormalizado);
            
            const response = await fetch('/api/usuario');
            if (response.ok) {
                const usuarios = await response.json();
                console.log('Usuários encontrados:', usuarios.length);
                
                // Verificar se já existe um usuário com o mesmo telefone
                const telefoneExistente = usuarios.find((usuario: any) => {
                    const telefoneUsuario = usuario.telefone.replace(/[^0-9]/g, '');
                    console.log('Comparando:', telefoneNormalizado, 'com', telefoneUsuario);
                    return telefoneUsuario === telefoneNormalizado;
                });
                
                if (telefoneExistente) {
                    console.log('Telefone duplicado encontrado:', telefoneExistente);
                    toast.error(`Telefone já cadastrado para o usuário: ${telefoneExistente.nome}`);
                    setLoading(false);
                    return;
                }
                
                console.log('Nenhum telefone duplicado encontrado, prosseguindo...');
            }
            
            setLoading(false);
            onConfirm({ 
                ...editedUser, 
                telefone: cleanPhone(editedUser.telefone) // Limpar telefone antes de enviar
            });
        } catch (error) {
            console.error('Erro ao verificar telefone:', error);
            setLoading(false);
            toast.error("Erro ao verificar telefone. Tente novamente.");
        }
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
                                        maxLength={14}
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
                                        maxLength={15}
                                    />
                                </div>
                            </div>
                            <Separator className="h-[2px] my-4" />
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
                                            placeholder="Ex: Rua das Flores"
                                        />
                                    </div>
                                    <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                        <Label>Número</Label>
                                        <Input
                                            className="text-black"
                                            name="numero"
                                            value={editedUser.endereco.numero || ""}
                                            onChange={handleInputChange}
                                            placeholder="Ex: 1234"
                                        />
                                    </div>
                                    <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                        <Label>Complemento</Label>
                                        <Input
                                            className="text-black"
                                            name="complemento"
                                            value={editedUser.endereco.complemento || ""}
                                            onChange={handleInputChange}
                                            placeholder="Ex: Casa 1"
                                        />
                                    </div>
                                    <div className="flex flex-col w-full sm:w-2/4 gap-1">
                                        <Label>Bairro</Label>
                                        <Input
                                            className="text-black"
                                            name="bairro"
                                            value={editedUser.endereco.bairro || ""}
                                            onChange={handleInputChange}
                                            placeholder="Ex: Centro"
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