import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/utils/verifyToken';
import { NextResponse } from 'next/server';

export async function PUT(request: Request) {
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
        // Lê os dados do corpo da requisição
        const { id, force } = await request.json();

        // Converte o ID para número
        const idNumber = parseInt(id, 10);

        if (isNaN(idNumber)) {
            return NextResponse.json({ error: "ID inválido." }, { status: 400 });
        }

        const transacao = await prisma.transacao.findUnique({
            where: { id: idNumber },
        });

        if (!transacao) {
            return NextResponse.json({ error: "Transação não encontrada." }, { status: 404 });
        }

        // Verifica se a transação é do tipo ENTRADA e se o parâmetro force não foi enviado
        if (transacao.tipo === "ENTRADA" && !force) {
            return NextResponse.json(
                { error: "Transação de entrada não pode ser excluída." },
                { status: 400 }
            );
        }

        const caixa = await prisma.caixa.findUnique({ where: { id: 1 } });

        if (!caixa) {
            return NextResponse.json({ error: "Caixa não encontrado." }, { status: 404 });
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

        return new NextResponse(null, { status: 204 }); // No Content
    } catch (error: any) {
        console.error('Erro ao excluir transacao:', error.message || error, error.stack);
        return new NextResponse(
            JSON.stringify({ error: 'Erro interno do servidor', details: error.message }),
            { status: 500 }
        );
    }
}
