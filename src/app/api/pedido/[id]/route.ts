import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client'
import { verifyToken } from '@/utils/verifyToken';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;

    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
        const id = Number(params.id);

        if (isNaN(id)) {
            return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
        }

        const pedido = await prisma.pedido.findUnique({
            where: { id },
            include: {
                itens: {
                    include: {
                        produto: true,
                    },
                },
                usuario: true,
                endereco: true
            },
        });

        if (!pedido) {
            return NextResponse.json({ error: 'Pedido não encontrado' }, { status: 404 });
        }

        return NextResponse.json(pedido);
    } catch (error: any) {
        console.error('Erro ao buscar pedido:', error.message || error, error.stack);
        return new NextResponse(
            `Erro interno do servidor: ${error.message}\nStack: ${error.stack}`,
            { status: 500 }
        );
    }
}

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;

    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
        const id = Number(params.id);

        if (isNaN(id)) {
            return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
        }

        const data = await request.json();
        const { formaPagamento, dataPedido, dataSaida, status, itens, observacao, dataEntrega, pago } = data;

        if (!formaPagamento && !dataPedido && !dataSaida && !status && !itens) {
            return NextResponse.json(
                { error: 'Nenhum campo foi fornecido para atualização.' },
                { status: 400 }
            );
        }

        const pedidoAtual = await prisma.pedido.findUnique({
            where: { id },
            include: { itens: true },
        });

        if (!pedidoAtual) {
            return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
        }

        let novoValorTotal = pedidoAtual.valorTotal; // Valor total atual (tipo Decimal)

        if (itens && itens.length > 0) {
            novoValorTotal = new Prisma.Decimal(0); // Inicializa como Decimal

            const itensData = []; // Lista para armazenar dados dos itens
            for (const item of itens) {
                const { produtoId, quantidade } = item;

                if (!produtoId || quantidade <= 0) {
                    return NextResponse.json(
                        { error: 'Produto inválido ou quantidade inválida.' },
                        { status: 400 }
                    );
                }

                const produto = await prisma.produto.findUnique({ where: { id: produtoId } });

                if (!produto) {
                    return NextResponse.json(
                        { error: `Produto com ID ${produtoId} não encontrado.` },
                        { status: 404 }
                    );
                }

                if (quantidade > produto.quantidade) {
                    return NextResponse.json(
                        {
                            error: `Quantidade solicitada do produto ${produto.nome} excede o estoque.`,
                        },
                        { status: 400 }
                    );
                }

                const valorUnitario = produto.precoVenda; // Obtém o valor unitário do produto
                novoValorTotal = novoValorTotal.add(valorUnitario.mul(quantidade)); // Calcula o total

                // Adiciona os dados do item
                itensData.push({
                    pedidoId: id,
                    produtoId: produtoId,
                    quantidade: quantidade,
                    valorUnitario: valorUnitario, // Atribui corretamente o valor unitário
                });
            }

            // Atualiza os itens do pedido
            await prisma.itemPedido.deleteMany({ where: { pedidoId: id } });
            await prisma.itemPedido.createMany({ data: itensData });
        }

        const pedidoAtualizado = await prisma.pedido.update({
            where: { id },
            data: {
                ...(dataEntrega && { dataEntrega: new Date(dataEntrega) }),
                ...(typeof pago !== 'undefined' && { pago }), // Inclui pago mesmo que seja false
                ...(observacao && { observacao }),
                ...(formaPagamento && { formaPagamento }),
                ...(dataPedido && { dataPedido: new Date(dataPedido) }),
                ...(dataSaida && { dataSaida: new Date(dataSaida) }),
                ...(status && { status }),
                valorTotal: novoValorTotal, // Envia como Decimal para o Prisma
            },
            include: {
                itens: {
                    include: {
                        produto: true,
                    },
                },
            },
        });

        return NextResponse.json(pedidoAtualizado, { status: 200 });
    } catch (error: any) {
        console.error('Erro ao atualizar pedido:', error.message || error, error.stack);
        return new NextResponse(
            `Erro interno do servidor: ${error.message}\nStack: ${error.stack}`,
            { status: 500 }
        );
    }
}