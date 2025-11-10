import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { subDays, startOfDay, endOfDay } from 'date-fns';
import { verifyToken } from '@/utils/verifyToken';

export async function GET(request: Request) {
    const tokenValidation = await verifyToken(request);
    if (tokenValidation instanceof NextResponse) {
        return tokenValidation; // Retorna erro de token se houver
    }
    
    const url = new URL(request.url);
    const startDateParam = url.searchParams.get('startDate');
    const endDateParam = url.searchParams.get('endDate');

    // Validação e definição do período
    const isValidDate = (date: string) => !isNaN(new Date(date).getTime());
    const startDate = startDateParam && isValidDate(startDateParam)
        ? new Date(startDateParam)
        : subDays(startOfDay(new Date()), 30);
    const endDate = endDateParam && isValidDate(endDateParam)
        ? new Date(endDateParam)
        : endOfDay(new Date());

    if (startDate > endDate) {
        return NextResponse.json(
            { error: 'A data inicial não pode ser maior que a data final.' },
            { status: 400 }
        );
    }

    try {
        // Consultas agregadas ao banco

        const totalVendas = await prisma.pedido.aggregate({
            _sum: { valorTotal: true },
            where: {
                dataEntrega: { gte: startDate, lte: endDate },
                status: 'ENTREGUE',
            },
        });

        const vendasPorMetodoPagamento = await prisma.pedido.groupBy({
            by: ['formaPagamento'],
            _count: { _all: true },
            _sum: { valorTotal: true },
            where: {
                dataEntrega: { gte: startDate, lte: endDate },
                status: 'ENTREGUE',
            },
        });

        const produtosMaisVendidos = await prisma.itemPedido.groupBy({
            by: ['produtoId'],
            _sum: { quantidade: true },
            where: {
                pedido: {
                    dataEntrega: { gte: startDate, lte: endDate },
                    status: 'ENTREGUE',
                },
            },
            orderBy: { _sum: { quantidade: 'desc' } },
            take: 5,
        });

        const produtosDetalhes = await Promise.all(
            produtosMaisVendidos.map(async (item) => ({
                ...item,
                produto: await prisma.produto.findUnique({
                    where: { id: item.produtoId },
                }),
            }))
        );

        const clientesTop = await prisma.pedido.groupBy({
            by: ['usuarioId'],
            _sum: { valorTotal: true },
            _count: { _all: true },
            where: {
                dataEntrega: { gte: startDate, lte: endDate },
                status: 'ENTREGUE',
            },
            orderBy: { _sum: { valorTotal: 'desc' } },
            take: 5,
        });

        const clientesDetalhes = await Promise.all(
            clientesTop.map(async (cliente) => ({
                ...cliente,
                usuario: await prisma.usuario.findUnique({
                    where: { id: cliente.usuarioId },
                }),
            }))
        );

        const pedidosCancelados = await prisma.pedido.count({
            where: {
                dataEntrega: { gte: startDate, lte: endDate },
                status: 'CANCELADO',
            },
        });

        const entradas = await prisma.transacao.aggregate({
            _sum: { valor: true },
            where: {
                data: { gte: startDate, lte: endDate },
                tipo: 'ENTRADA',
            },
        });

        const saidas = await prisma.transacao.aggregate({
            _sum: { valor: true },
            where: {
                data: { gte: startDate, lte: endDate },
                tipo: 'SAIDA',
            },
        });


        return NextResponse.json(
            {
                periodo: { startDate, endDate },
                totalDinheiro: vendasPorMetodoPagamento.find((v) => v.formaPagamento === 'DINHEIRO')?._sum.valorTotal || 0,
                totalCartao: vendasPorMetodoPagamento.find((v) => v.formaPagamento === 'CARTAO')?._sum.valorTotal || 0,
                totalPix: vendasPorMetodoPagamento.find((v) => v.formaPagamento === 'PIX')?._sum.valorTotal || 0,
                totalCortesia: vendasPorMetodoPagamento.find((v) => v.formaPagamento === 'CORTESIA')?._sum.valorTotal || 0,
                totalVendas: totalVendas._sum.valorTotal || 0,
                vendasPorMetodoPagamento,
                produtosMaisVendidos: produtosDetalhes,
                clientesTop: clientesDetalhes,
                pedidosCancelados,
                entradas: entradas._sum.valor || 0,
                saidas: saidas._sum.valor || 0,
            },
            { status: 200 }
        );
    } catch (error: any) {
        console.error('Erro ao obter dados do dashboard:', error);
        return NextResponse.json(
            { error: 'Erro ao obter dados do dashboard', details: error.message },
            { status: 500 }
        );
    }
}
