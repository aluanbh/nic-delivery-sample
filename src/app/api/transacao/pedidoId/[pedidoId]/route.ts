import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/utils/verifyToken';

export async function GET(request: Request, props: { params: Promise<{ pedidoId: string }> }) {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
        const params = await props.params;
    try {
        await params;

        const transacoes = await prisma.transacao.findMany({
            where: {
                pedidoId: parseInt(params.pedidoId),
            },
        });

        if (transacoes) {
            return NextResponse.json(transacoes);
        } else {
            return NextResponse.json({ error: 'Transações não encontradas' }, { status: 404 });
        }
    }
    catch (error) {
        console.error(error);
        return NextResponse.error();
    }
}


export async function PUT(request: Request, props: { params: Promise<{ pedidoId: string }> }) {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
        const params = await props.params;

    try {
        // Converte o ID para número
        const pedidoId = parseInt(params.pedidoId, 10);
        if (isNaN(pedidoId)) {
            return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
        }

        // Busca a transação pelo pedidoId
        const transacao = await prisma.transacao.findFirst({
            where: {
                pedidoId: pedidoId,
            },
        });


        if (!transacao) {
            return NextResponse.json({ error: 'Transação não encontrada.' }, { status: 404 });
        }

        // Busca o caixa associado
        const caixa = await prisma.caixa.findUnique({ where: { id: 1 } });

        if (!caixa) {
            return NextResponse.json({ error: 'Caixa não encontrado.' }, { status: 404 });
        }

        // Converte `Decimal` para número
        const saldoAtual = parseFloat(caixa.saldo.toString());
        const valorTransacao = parseFloat(transacao.valor.toString());

        // Calcula o novo saldo
        let novoSaldo;
        if (transacao.tipo === "SAIDA") {
            novoSaldo = saldoAtual + valorTransacao;
        } else if (transacao.tipo === "ENTRADA") {
            novoSaldo = saldoAtual - valorTransacao;
        } else if (transacao.tipo === "CORTESIA") {
            novoSaldo = saldoAtual;
        }


        // Atualiza o saldo do caixa
        await prisma.caixa.update({
            where: { id: transacao.caixaId },
            data: {
                saldo: novoSaldo,
            },
        });

        // Exclui a transação
        await prisma.transacao.delete({ where: { id: transacao.id } });

        // Retorna uma resposta JSON indicando sucesso
        return NextResponse.json({ message: 'Transação excluída com sucesso.' }, { status: 200 });
    } catch (error: any) {
        console.error('Erro no servidor:', error);
        return NextResponse.json(
            { error: 'Erro interno do servidor.', details: error.message },
            { status: 500 }
        );
    }
}
