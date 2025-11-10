import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/utils/verifyToken';
import { NextResponse } from 'next/server';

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
        : null;
    const endDate = endDateParam && isValidDate(endDateParam)
        ? new Date(endDateParam)
        : null;

    if (startDate && endDate && startDate > endDate) {
        return NextResponse.json(
            { error: 'A data inicial não pode ser maior que a data final.' },
            { status: 400 }
        );
    }

    try {
        // Configurar o filtro de datas condicionalmente
        const dateFilter = startDate && endDate
            ? { data: { gte: startDate, lte: endDate } }
            : {};

        // Consultas agregadas ao banco
        const caixa = await prisma.caixa.findUnique({
            where: {
                id: 1,
            },
            include: {
                transacoes: {
                    where: dateFilter,
                },
            },
        });

        // Verificar se o caixa foi encontrado
        if (!caixa) {
            return NextResponse.json(
                { error: 'Caixa não encontrado.' },
                { status: 404 }
            );
        }

        // Retornar o formato desejado
        const response = {
            saldo: caixa.saldo,
            transacoes: caixa.transacoes,
        };

        return NextResponse.json(response);
    } catch (error: any) {
        console.error('Erro ao obter dados do caixa:', error);
        return NextResponse.json(
            { error: 'Erro ao obter dados do caixa', details: error.message },
            { status: 500 }
        );
    }
}


