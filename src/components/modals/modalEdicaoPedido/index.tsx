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
import { maskEndereco, maskMoney, maskPhones, tipoPagamento } from "@/utils/conversoes";
import LoadingScreenModal from "@/components/loadingModal";
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trash } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

interface ModalEdicaoProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (updatedUser: any) => void;
    title: string;
    pedidoId: string;
}

export default function ModalEdicaoPedido({
    open,
    onClose,
    onConfirm,
    title,
    pedidoId,
}: ModalEdicaoProps) {
    const [loading, setLoading] = useState(false);
    const [editavel, setEditavel] = useState(false);
    const [products, setProducts] = useState<any[]>([]);
    const [editedInvoice, setEditedInvoice] = useState({
        id: "",
        observacao: "",
        formaPagamento: "",
        dataSaida: "",
        dataEntrega: "",
        pago: false,
        dataPedido: "",
        valorTotal: 0,
        status: "",
        itens: [] as any[],
        endereco: {} as any,
        usuario: {} as any,
    });
    const [newItem, setNewItem] = useState({
        produto: null as any,
        quantidade: 1,
        valorUnitario: 0,
        valorTotal: 0,
    });


    useEffect(() => {
        if (open && pedidoId) {
            fetchInvoice(pedidoId);
            fetchProducts();
        }
    }, [open, pedidoId]);

    const fetchInvoice = async (id: string) => {
        if (!id) return;
        try {
            setLoading(true);
            const response = await fetch(`/api/pedido/${id}`);
            const data = await response.json();
            if (data.status === "PENDENTE" || data.status === "EM_PREPARO") {
                setEditavel(true);
            } else {
                setEditavel(false);
            }
            setEditedInvoice(data);
        } catch (error) {
            toast.error("Erro ao buscar os dados do pedido");
            onClose();
        } finally {
            setLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await fetch("/api/produto");
            const data = await response.json();
            const filteredData = data.filter((product: any) => product.status);
            setProducts(filteredData);
        } catch (error) {
            console.error("Erro ao buscar os produtos:", error);
        }
    };

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;

        if (name === "valor") {
            const numericValue = value.replace(/\D/g, "");
            setEditedInvoice((prev) => ({
                ...prev,
                [name]: Number(numericValue) / 100,
            }));
        } else {
            setEditedInvoice((prev) => ({
                ...prev,
                [name]: value,
            }));
        }
    };


    const handleNewItemChange = (field: string, value: any) => {
        setNewItem((prev) => {
            const updatedItem = { ...prev, [field]: value };

            if (field === "produto" && value) {
                updatedItem.valorUnitario = value.precoVenda;
                updatedItem.valorTotal = updatedItem.quantidade * value.precoVenda;
            }

            if (field === "quantidade" && updatedItem.produto) {
                updatedItem.valorTotal = value * updatedItem.produto.precoVenda;
            }

            return updatedItem;
        });
    };

    const addNewItem = () => {
        if (!newItem.produto || newItem.quantidade <= 0) {
            toast.error("Por favor, selecione um produto e informe a quantidade.");
            return;
        }

        setEditedInvoice((prev) => ({
            ...prev,
            itens: [...prev.itens, { ...newItem }],
        }));

        setNewItem({ produto: null, quantidade: 1, valorUnitario: 0, valorTotal: 0 });
    };



    const handleConfirm = () => {
        const sanitizedInvoice = {
            ...editedInvoice,
            itens: editedInvoice.itens.map((item) => ({
                produtoId: item.produto.id,
                quantidade: item.quantidade,
            })),
        };
        onConfirm(sanitizedInvoice);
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
                                <Label>Nome Cliente</Label>
                                <Input
                                    disabled
                                    className="text-black"
                                    name="nome"
                                    value={editedInvoice?.usuario?.nome || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: Frango Assado"
                                />
                            </div>
                            <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                <Label>Telefone</Label>
                                <Input
                                    disabled
                                    className="text-black"
                                    name="telefone"
                                    value={maskPhones(editedInvoice?.usuario?.telefone || "") || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: 61 99999-9999"
                                />
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="flex flex-col w-full sm:w-3/4 gap-1">
                                <Label>Endereço</Label>
                                <Input
                                    disabled
                                    className="text-black"
                                    name="endereco"
                                    value={maskEndereco(editedInvoice?.endereco || {}) || ""}
                                    onChange={handleInputChange}
                                    placeholder="Ex: Rua 1, Quadra 2, Lote 3"
                                />
                            </div>
                            <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                <Label>Forma de Pagamento</Label>
                                <Select
                                    disabled={!editavel}
                                    value={editedInvoice?.formaPagamento || ""}
                                    onValueChange={(value) => {
                                        handleInputChange({ target: { name: "formaPagamento", value } } as any);
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue>
                                            {tipoPagamento(editedInvoice?.formaPagamento || "") || "Selecione a forma de pagamento"}
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="PIX">PIX</SelectItem>
                                        <SelectItem value="CARTAO">Cartão</SelectItem>
                                        <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                                        <SelectItem value="CORTESIA">Cortesia</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="flex flex-col w-full sm:w-2/4 gap-1">
                                <Label>Data Entrega</Label>
                                <Input
                                    type="date"
                                    disabled={!editavel}
                                    name="dataEntrega" // Adiciona o nome correto
                                    value={editedInvoice?.dataEntrega?.split("T")[0] || ""} // Garante que o formato do valor é compatível
                                    onChange={handleInputChange} // Usa a função centralizada
                                />
                            </div>

                            <div className="flex flex-col w-full sm:w-2/4 gap-1">
                                <Label>Já foi Pago?</Label>
                                <Select
                                    disabled={!editavel}
                                    value={editedInvoice?.pago ? "SIM" : "NAO"}
                                    onValueChange={(value) =>
                                        setEditedInvoice((prev) => ({ ...prev, pago: value === "SIM" }))
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue>{editedInvoice?.pago ? "SIM" : "NÃO"}</SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="SIM">Sim</SelectItem>
                                        <SelectItem value="NAO">Não</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                        </div>
                        <Separator className="h-[2px] my-3" />
                        <ScrollArea className="max-h-[30vh]">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr>
                                        <th>Produto</th>
                                        <th>Quantidade</th>
                                        <th>Valor Unitário</th>
                                        <th>Valor Total</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {editedInvoice?.itens.map((item, index) => (
                                        <tr key={index}>
                                            <td>{item.produto.nome}</td>
                                            <td className="text-center">
                                                <Input
                                                    disabled={!editavel}
                                                    className="border-none text-center shadow-none"
                                                    type="number"
                                                    name="quantidade"
                                                    value={item.quantidade}
                                                    onChange={(e) => {
                                                        const inputValue = Number(e.target.value);

                                                        if (inputValue >= 0) {
                                                            const newItens = editedInvoice.itens.map((it, i) => {
                                                                if (i === index) {
                                                                    return { ...it, quantidade: inputValue };
                                                                }
                                                                return it;
                                                            });
                                                            setEditedInvoice((prev) => ({ ...prev, itens: newItens }));
                                                        }
                                                    }}
                                                />

                                            </td>
                                            <td className="text-center">{maskMoney(item.produto.precoVenda)}</td>
                                            <td className="text-center">{maskMoney(item.quantidade * item.produto.precoVenda)}</td>
                                            <td>
                                                <Button disabled={!editavel} onClick={() => {
                                                    const newItens = editedInvoice.itens.filter((_, i) => i !== index);
                                                    setEditedInvoice((prev) => ({ ...prev, itens: newItens }));
                                                }}>
                                                    <Trash className={`${editavel ? "h-6 w-6 text-red-500" : "h-6 w-6 text-gray-300 cursor-not-allowed"}`} />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </ScrollArea>

                        {editavel && products.length > editedInvoice.itens.length && (

                            <div className="flex flex-col sm:flex-row gap-3 justify-between items-end">
                                <div className="flex flex-col w-full sm:w-1/2 gap-1">
                                    <Label>Produto</Label>
                                    <Select
                                        onValueChange={(value) => {
                                            const selectedProduct = products.find((p) => p.id === value);
                                            handleNewItemChange("produto", selectedProduct);
                                        }}
                                    >
                                        <SelectTrigger>
                                            <SelectValue>
                                                {newItem.produto ? newItem.produto.nome : "Selecione um produto"}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                            {products
                                                .filter((product) =>
                                                    !editedInvoice.itens.some((item) => item.produto.id === product.id)
                                                )
                                                .map((product) => (
                                                    <SelectItem key={product.id} value={product.id}>
                                                        {product.nome}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                    <Label>Quantidade</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={newItem.quantidade}
                                        onChange={(e) => handleNewItemChange("quantidade", Number(e.target.value))}
                                        placeholder="Ex: 1"
                                    />
                                </div>

                                <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                    <Label>Valor Unitário</Label>
                                    <Input
                                        disabled
                                        value={maskMoney(newItem.valorUnitario)}
                                        placeholder="Ex: 10,00"
                                    />
                                </div>

                                <div className="flex flex-col w-full sm:w-1/4 gap-1">
                                    <Label>Valor Total</Label>
                                    <Input
                                        disabled
                                        value={maskMoney(newItem.valorTotal)}
                                        placeholder="Ex: 10,00"
                                    />
                                </div>

                                <button
                                    onClick={addNewItem}
                                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                                >
                                    Adicionar
                                </button>
                            </div>
                        )}


                        <div className="flex flex-col sm:flex-row gap-3 justify-between">
                            <div className="flex flex-col w-full gap-1">
                                <Label>Obeservações</Label>
                                <Textarea
                                    disabled={!editavel}
                                    className="text-black"
                                    name="observacao"
                                    value={editedInvoice?.observacao || ""}
                                    onChange={handleInputChange}
                                    placeholder=""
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
