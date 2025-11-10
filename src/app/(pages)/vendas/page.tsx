'use client';

import LoadingScreenInterno from "@/components/loadingInterno";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import ModalRegistroUsuario from "@/components/modals/modalRegistroUsuario";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const VendasPage = () => {
    const [loading, setLoading] = useState(false);
    const [usuarios, setUsuarios] = useState<any[]>([]);
    const [produtos, setProdutos] = useState<any[]>([]);
    const [selectedUsuario, setSelectedUsuario] = useState<any>(null);
    const [isPopoverOpen, setIsPopoverOpen] = useState(false);
    const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
    const [newClient, setNewClient] = useState({
        nome: "",
        telefone: "",
        endereco: "",
    });

    const [dataEntrega, setDataEntrega] = useState<string>(
        new Date().toISOString().split('T')[0] // Garante o formato YYYY-MM-DD
    );
    const [pago, setPago] = useState<any>(false);
    const [sale, setSale] = useState<any>({
        usuarioId: "",
        formaPagamento: "",
        observacao: "",
        status: "PENDENTE",
        itens: [],
        pago: false,
    });

    const [newItem, setNewItem] = useState({
        produto: null as any,
        quantidade: 1,
        valorUnitario: 0,
        valorTotal: 0,
    });

    const fetchData = async () => {
        try {
            setLoading(true);
            const [responseUser, responseProd] = await Promise.all([fetch("/api/usuario"), fetch("/api/produto")]);
            const [dataUser, dataProd] = await Promise.all([responseUser.json(), responseProd.json()]);
            const dataProdFiltered = dataProd.filter((p: { status: boolean; }) => p.status);
            setUsuarios(dataUser);
            setProdutos(dataProdFiltered);
        } catch (error) {
            toast.error("Erro ao buscar os dados");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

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

        setSale((prev: any) => ({
            ...prev,
            itens: [...prev.itens, { ...newItem }],
        }));

        setNewItem({ produto: null, quantidade: 1, valorUnitario: 0, valorTotal: 0 });
    };

    const removeItem = (index: number) => {
        setSale((prev: any) => ({
            ...prev,
            itens: prev.itens.filter((_: any, i: number) => i !== index),
        }));
    };

    const handleConfirm = async () => {
        if (!sale.formaPagamento || !sale.usuarioId || !sale.formaPagamento || sale.itens.length === 0 || sale.itens.some((item: { quantidade: any; }) => item.quantidade <= 0)) {
            toast.error("Por favor, preencha todos os campos.");
            return;
        }
        const sanitizedSale = {
            ...sale,
            dataEntrega: dataEntrega, // Garante a data correta
            itens: sale.itens.map((item: any) => ({
                produtoId: item.produto.id,
                quantidade: item.quantidade,
            })),
        };

        try {
            setLoading(true);
            const response = await fetch("/api/pedido", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(sanitizedSale),
            });

            if (response.ok) {
                toast.success("Venda realizada com sucesso!");
                setSale({ usuarioId: "", formaPagamento: "", status: "PENDENTE", itens: [] });
            } else {
                toast.error("Erro ao realizar a venda.");
            }
        } catch (error) {
            toast.error("Erro ao realizar a venda.");
        } finally {
            setLoading(false);
        }
    };

    const availableProducts = produtos.filter(
        (produto) => !sale.itens.some((item: { produto: { id: any; }; }) => item.produto.id === produto.id)
    );

    const isProductSelectDisabled = availableProducts.length === 0;

    const handleUserSelect = (userId: string) => {
        const user = usuarios.find((u) => u.id === userId);
        setSelectedUsuario(user);
        setSale((prev: any) => ({ ...prev, usuarioId: userId }));
        setIsPopoverOpen(false); // Fechar o popover após a seleção
    };

    const handleNewClientConfirm = async (newClient: any) => {
        try {
            setLoading(true);
            const response = await fetch("/api/usuario", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newClient),
            });

            if (response.ok) {
                const novoCliente = await response.json();
                setUsuarios(prev => [...prev, novoCliente]);
                setSelectedUsuario(novoCliente);
                setSale((prev: { usuarioId: string; formaPagamento: string; observacao: string; status: string; itens: any[]; }) => ({ ...prev, usuarioId: novoCliente.id }));
                setIsNewClientModalOpen(false);
                toast.success("Cliente cadastrado com sucesso!");
            } else {
                toast.error("Erro ao cadastrar cliente.");
            }
        } catch (error) {
            toast.error("Erro ao cadastrar cliente.");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <LoadingScreenInterno />;
    }

    return (
        <div className="p-4 flex flex-col h-[95%]">
            <div className="flex flex-row justify-between mb-4">
                <h1 className="text-2xl font-bold mb-4">Realizar Venda</h1>
                <div className="flex flex-row gap-4 items-end">
                 
                    <Button 
                        variant="outline" 
                        className="h-10"
                        onClick={() => setIsNewClientModalOpen(true)}
                    >
                        Novo Cliente
                    </Button>
                    <div className="flex flex-col gap-1">
                        <Label>Data de Entrega</Label>
                        <Input
                            type="date"
                            value={dataEntrega}
                            onChange={(e) => setDataEntrega(e.target.value)}
                        />
                    </div>
                </div>
                
            </div>

            <ModalRegistroUsuario
                open={isNewClientModalOpen}
                onClose={() => setIsNewClientModalOpen(false)}
                onConfirm={handleNewClientConfirm}
                title="Cadastrar Novo Cliente"
            />

            <div className="flex flex-col gap-4 flex-grow">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex flex-col w-full sm:w-3/6 gap-1">
                        <Label>Cliente</Label>
                        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start">
                                    {selectedUsuario
                                        ? `${selectedUsuario.nome} (${selectedUsuario.telefone.replace(/\D/g, "")})`
                                        : "Selecione um cliente"}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="p-0 w-full">
                                <Command>
                                    <CommandInput placeholder="Buscar cliente..." />
                                    <CommandList>
                                        <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                                        <CommandGroup>
                                            {usuarios.map((usuario) => (
                                                <CommandItem
                                                    key={usuario.id}
                                                    onSelect={() => handleUserSelect(usuario.id)}
                                                >
                                                    {usuario.nome} ({usuario.telefone.replace(/\D/g, "")})
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    </div>
                    <div className="flex flex-row w-full sm:w-3/6 gap-4">
                        <div className="flex flex-col w-full sm:w-2/3 gap-1">
                            <Label>Forma de Pagamento</Label>
                            <Select

                                onValueChange={(value) => setSale((prev: any) => ({ ...prev, formaPagamento: value }))}
                            >
                                <SelectTrigger>
                                    <SelectValue>
                                        {sale.formaPagamento || "Selecione uma forma de pagamento"}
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
                        <div className="flex flex-col w-full sm:w-2/3 gap-1">
                            <Label>Já pago?</Label>
                            <Select
                                //se for cortesia, desabilita o campo de pagamento
                                disabled={sale.formaPagamento === "CORTESIA"}
                                onValueChange={(value) => setSale((prev: any) => ({ ...prev, pago: value === "true" }))}
                            >
                                <SelectTrigger>
                                    <SelectValue>
                                        {sale.pago ? "Sim" : "Não"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="true">Sim</SelectItem>
                                    <SelectItem value="false">Não</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col gap-4">
                    <Label>Obeservações</Label>
                    <Textarea
                        className="text-black"
                        name="observacao"
                        value={sale.observacao || ""}
                        onChange={(e) => setSale((prev: any) => ({ ...prev, observacao: e.target.value }))}
                        placeholder=""
                    />
                </div>

                <div className="flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex flex-col w-full sm:w-2/3 gap-1">
                            <Label>Produto</Label>
                            <Select
                                onValueChange={(value) => {
                                    const selectedProduct = produtos.find((p) => p.id === value);
                                    handleNewItemChange("produto", selectedProduct);
                                }}
                                disabled={isProductSelectDisabled}
                            >
                                <SelectTrigger>
                                    <SelectValue>
                                        {newItem.produto ? newItem.produto.nome : "Selecione um produto"}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {availableProducts.map((produto) => (
                                        <SelectItem key={produto.id} value={produto.id}>
                                            {produto.nome}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-row w-full sm:w-1/3 gap-4">
                            <div className="flex flex-col w-full  gap-1">
                                <Label>Quantidade</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={newItem.quantidade}
                                    onChange={(e) => handleNewItemChange("quantidade", Number(e.target.value))}
                                    placeholder="Ex: 1"
                                />

                            </div>
                            <button
                                onClick={addNewItem}
                                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 self-end"
                                disabled={isProductSelectDisabled}
                            >
                                Adicionar
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex-grow">
                    <h2 className="text-lg font-bold">Itens</h2>
                    <ScrollArea className="max-h-[45vh] mt-2">
                        {sale.itens.length > 0 ? (
                            <div className="mt-2 flex flex-col">
                                {sale.itens.map((item: any, index: number) => (
                                    <div key={index} className="flex justify-between items-center py-2 border-b gap-8">
                                        <span className="flex-grow">{item.produto.nome} - {item.quantidade}x</span>
                                        <span className="w-32 text-right font-bold">R$ {item.valorTotal.toFixed(2)}</span>
                                        <button
                                            onClick={() => removeItem(index)}
                                            className="text-red-500 hover:text-red-700"
                                        >
                                            Remover
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-2 text-gray-600">Nenhum item adicionado.</p>
                        )}
                    </ScrollArea>


                </div>
                {/* valor total dos itens */}
                <div className="flex justify-end mt-2">
                    <span className="font-bold text-2xl">Total: R$ {sale.itens.reduce((acc: number, item: { valorTotal: number; }) => acc + item.valorTotal, 0).toFixed(2)}</span>
                </div>
                {/* Botão fixo no final */}
                <button
                    onClick={handleConfirm}
                    className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600 mt-auto"
                >
                    Confirmar Venda
                </button>
            </div>
        </div>
    );
};

export default VendasPage;
