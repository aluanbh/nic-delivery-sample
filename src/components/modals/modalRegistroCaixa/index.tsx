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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ModalRegistroProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (updatedUser: any) => void;
    title: string;
}

export default function ModalRegistroCaixa({
    open,
    onClose,
    onConfirm,
    title,
}: ModalRegistroProps) {
    const [loading, setLoading] = useState(false);
    const [editedTransaction, setEditedTransaction] = useState({
        descricao: "",
        formaPagamento: "",
        valor: 0,
        data: new Date(),
        caixaId: 1,
        observacao: "",
        tipo: "SAIDA",
    });

    const zerarHoras = (date: Date): Date => {
        const localDate = new Date(date);
        localDate.setHours(0, 0, 0, 0); // Zera hora, minuto, segundo e milissegundo
        const timezoneOffset = localDate.getTimezoneOffset() * 60000; // Compensa o fuso horário
        return new Date(localDate.getTime() - timezoneOffset); // Ajusta para horário local
    };

    useEffect(() => {
        if (open) {
            setEditedTransaction({
                descricao: "",
                formaPagamento: "",
                valor: 0,
                data: zerarHoras(new Date()), // Data com hora zerada considerando fuso horário
                caixaId: 1,
                observacao: "",
                tipo: "SAIDA",
            });
        }
    }, [open]);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;

        if (name === "data") {
            const newDate = new Date(value);
            setEditedTransaction((prev) => ({
                ...prev,
                data: zerarHoras(newDate),
            }));
        } else if (name === "formaPagamento" || name === "valor") {
            const numericValue = value.replace(/\D/g, "");
            setEditedTransaction((prev) => ({
                ...prev,
                [name]: Number(numericValue) / 100,
            }));
        } else {
            setEditedTransaction((prev) => ({
                ...prev,
                [name]: value,
            }));
        }
    };

    const handleConfirm = () => {
        onConfirm({ ...editedTransaction });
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
                        <div className="flex flex-row ">
                            <div className="flex flex-col w-full gap-1">
                                <Label>Motivo</Label>
                                <Input
                                    className="text-black"
                                    name="descricao"
                                    value={editedTransaction?.descricao || ""}
                                    onChange={handleInputChange}
                                    placeholder="Compra material"
                                />
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="flex flex-col w-full sm:w-1/3 gap-1">
                                <Label>Valor</Label>
                                <Input
                                    className="text-black"
                                    name="valor"
                                    value={maskMoney(editedTransaction?.valor || 0) || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: 10,00"
                                />
                            </div>
                            <div className="flex flex-col w-full sm:w-1/3 gap-1">
                                <Label>Forma de Pagamento</Label>
                                <Select
                                    name="formaPagamento"
                                    onValueChange={(value) =>
                                        setEditedTransaction((prev) => ({
                                            ...prev,
                                            formaPagamento: value,
                                        }))
                                    }
                                    value={editedTransaction?.formaPagamento || ""}
                                >
                                    <SelectTrigger>
                                        <SelectValue>
                                            {editedTransaction?.formaPagamento || "Selecione..."}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="PIX">PIX</SelectItem>
                                        <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                                        <SelectItem value="CARTAO">Cartão</SelectItem>
                                        <SelectItem value="CORTESIA">Cortesia</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex flex-col w-full sm:w-1/3 gap-1">
                                <Label>Data</Label>
                                <Input
                                    className="text-black"
                                    name="data"
                                    value={editedTransaction.data.toISOString().split("T")[0]}
                                    onChange={handleInputChange}
                                    type="date"
                                />
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="flex flex-col w-full gap-1">
                                <Label>Descrição</Label>
                                <Textarea
                                    className="text-black"
                                    name="observacao"
                                    value={editedTransaction?.observacao || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: Compra de material para produção de frango assado"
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
