
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/utils/verifyToken';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const tokenValidation = await verifyToken(request);
    if (tokenValidation instanceof NextResponse) {
        return tokenValidation; // Retorna erro de token se houver
    }

    const dataEntrega = new URL(request.url).searchParams.get('dataEntrega');
    try {
        const pedidos = await prisma.pedido.findMany({
            include: {
                itens: {
                    include: {
                        produto: {
                            select: {
                                nome: true,
                            }
                        }
                    }
                },
                usuario: {   // Inclui os dados do usuário relacionado ao pedido
                    select: {
                        telefone: true, // Seleciona apenas o campo "telefone"
                        nome: true,     // Opcional: se quiser outros dados como nome
                    },
                },
                endereco: {
                    select: {
                        bairro: true,
                        rua: true,
                        numero: true,
                        complemento: true,
                    }
                }
            },
            where: {
                dataEntrega: dataEntrega ? {
                    gte: new Date(dataEntrega),
                    lt: new Date(dataEntrega + 'T23:59:59.999Z')
                } : undefined,
            },
            orderBy: {
                id: 'desc' // Ordena os pedidos de forma decrescente pelo campo "id"
            }
        });

        if (!pedidos) {
            return new NextResponse('Pedido não encontrado', { status: 404 });
        }

        return NextResponse.json(pedidos);
    } catch (error: any) {
        console.error('Erro ao buscar dados do pedido:', error.message || error, error.stack);
        return new NextResponse(`Erro interno do servidor: ${error.message}\nStack: ${error.stack}`, { status: 500 });
    }
}


export async function POST(request: Request) {
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
        const data = await request.json();

        // Validar campos obrigatórios
        const { usuarioId, formaPagamento, itens, observacao, dataEntrega, pago } = data;
        console.log('data', data)
        //pega o id do endereço do usuário atraves do id do usuario 
        const user = await prisma.usuario.findUnique({
            where: {
                id: usuarioId,
            },
            include: {
                endereco: true,
            },
        });

        if (!user || !user.endereco || !user.endereco.id) {
            return NextResponse.json({ error: 'Usuário ou Endereço não cadastrado' }, { status: 404 });
        }

        const enderecoId = user.endereco.id;

        if (!usuarioId || !formaPagamento || !itens || itens.length === 0) {
            return NextResponse.json(
                { error: "Campos obrigatórios estão faltando ou itens não fornecidos." },
                { status: 400 }
            );
        }

        // Verificar se os produtos existem e calcular valor total
        let valorTotal = 0;
        const itemPedidos = [];
        for (const item of itens) {
            const { produtoId, quantidade } = item;

            if (!produtoId || quantidade <= 0) {
                return NextResponse.json(
                    { error: "Produto inválido ou quantidade inválida." },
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

            valorTotal += produto.precoVenda.toNumber() * quantidade;

            itemPedidos.push({
                produtoId,
                quantidade,
                valorUnitario: produto.precoVenda,
            });
        }

        // Criar o pedido
        const pedido = await prisma.pedido.create({
            data: {
                usuarioId,
                enderecoId,
                formaPagamento,
                observacao,
                valorTotal,
                pago,
                dataEntrega: dataEntrega ? new Date(dataEntrega) : null,
                dataPedido: new Date(),
                status: "PENDENTE",
                itens: {
                    create: itemPedidos,
                },
            },
            include: {
                itens: true,
            },
        });

        // Atualizar o estoque dos produtos
        for (const item of itens) {
            await prisma.produto.update({
                where: { id: item.produtoId },
                data: {
                    quantidade: {
                        decrement: item.quantidade,
                    },
                },
            });
        }

        return NextResponse.json(pedido, { status: 200 });
    } catch (error: any) {
        console.error('Erro ao criar pedido:', error.message || error, error.stack);
        return new NextResponse(
            `Erro interno do servidor: ${error.message}\nStack: ${error.stack}`,
            { status: 500 }
        );
    }
}

