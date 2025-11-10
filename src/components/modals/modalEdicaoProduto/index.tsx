import React, { useEffect, useState } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { maskCpf, maskMoney, maskPhones } from "@/utils/conversoes";
import LoadingScreenModal from "@/components/loadingModal";
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea";

interface ModalEdicaoProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (updatedUser: any) => void;
    title: string;
    productId: string;
}

export default function ModalEdicaoProduto({
    open,
    onClose,
    onConfirm,
    title,
    productId,
}: ModalEdicaoProps) {
    const [loading, setLoading] = useState(false);
    const [editedProduct, setEditedProduct] = useState({
        id: "",
        nome: "",
        descricao: "",
        precoVenda: 0,
        precoCusto: 0,
        unidade: "",
        quantidade: 0,
        status: true,
    });

    // Estado separado para controlar o status do produto
    const [status, setStatus] = useState<string>(editedProduct.status ? "true" : "false");

    useEffect(() => {
        if (open && productId) {
            fetchProduct(productId);
        }
    }, [open, productId]);

    const fetchProduct = async (id: string) => {
        if (!id) return;
        try {
            setLoading(true);
            const response = await fetch(`/api/produto/${id}`);
            const data = await response.json();
            setEditedProduct(data);
            setStatus(data.status ? "true" : "false");  // Atualiza o estado de status como string
        } catch (error) {
            console.error("Erro ao buscar os dados do usuário:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;

        if (name === "precoVenda" || name === "precoCusto") {
            // Se o campo for "valor", remove os caracteres não numéricos e atualiza o valor numérico
            const numericValue = value.replace(/\D/g, ""); // Remove qualquer coisa que não seja número
            setEditedProduct((prev) => ({
                ...prev,
                [name]: Number(numericValue) / 100, // Converte para valor numérico com centavos
            }));
        } else {
            // Para os outros campos, apenas atualize o valor
            setEditedProduct((prev) => ({
                ...prev,
                [name]: value,
            }));
        }
    };

    const handleStatusChange = (value: string) => {
        const newStatus = value === "true"; // Converte de volta para boolean
        setStatus(value);
        setEditedProduct((prev) => ({
            ...prev,
            status: newStatus,
        }));
    };

    const handleConfirm = () => {
        onConfirm({ ...editedProduct });
    };

    return (
        <AlertDialog open={open} onOpenChange={onClose}>
            <AlertDialogContent className="max-w-[92%] sm:max-w-3xl">
                <AlertDialogHeader>
                    <AlertDialogTitle>{!loading && title}</AlertDialogTitle>
                </AlertDialogHeader>
                {loading ? (
                    <div className="flex flex-row justify-center">
                        <LoadingScreenModal />
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="flex flex-col w-full sm:w-3/4 gap-1">
                                <Label>Nome</Label>
                                <Input
                                    className="text-black"
                                    name="nome"
                                    value={editedProduct?.nome || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: Frango Assado"
                                />
                            </div>
                            <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                <Label>Quantidade</Label>
                                <Input
                                    className="text-black"
                                    name="quantidade"
                                    value={editedProduct?.quantidade || 0}
                                    onChange={handleInputChange}
                                    placeholder="Ex: 10"
                                    type="number"
                                />
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                <Label>Preço Custo</Label>
                                <Input
                                    className="text-black"
                                    name="precoCusto"
                                    value={maskMoney(editedProduct?.precoCusto || 0) || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: 10,00"

                                />
                            </div>
                            <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                <Label>Preço Venda</Label>
                                <Input
                                    className="text-black"
                                    name="precoVenda"
                                    value={maskMoney(editedProduct?.precoVenda || 0) || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: 10,00"

                                />
                            </div>
                            <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                <Label>Unidade</Label>
                                <Input
                                    className="text-black"
                                    name="unidade"
                                    value={editedProduct?.unidade || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: Kg"
                                />
                            </div>
                            <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                <Label>Status</Label>
                                <div className="flex items-center space-x-2 w-full h-full justify-center sm:border-[1px] rounded-md">
                                    <RadioGroup value={status} onValueChange={handleStatusChange} className="flex flex-row justify-between items-center w-full px-3">
                                        <div className="flex flex-row gap-3">
                                            <RadioGroupItem value="true">Ativo</RadioGroupItem>
                                            <Label>Ativo</Label>
                                        </div>
                                        <div className="flex flex-row gap-3">
                                            <RadioGroupItem value="false">Inativo</RadioGroupItem>
                                            <Label>Inativo</Label>
                                        </div>
                                    </RadioGroup>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="flex flex-col w-full gap-1">
                                <Label>Descrição</Label>
                                <Textarea
                                    className="text-black"
                                    name="descricao"
                                    value={editedProduct?.descricao || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: Frango Assado com batatas e arroz em um molho especial"
                                />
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
