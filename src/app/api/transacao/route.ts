import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/utils/verifyToken';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
    try {
        const data = await request.json();

        // Campos obrigatórios do produto
        const requiredFields = ["descricao", "valor", "tipo", "formaPagamento", "data", "caixaId"];
        const missingFields = requiredFields.filter((field) => !data[field]);

        // Verificar se algum campo obrigatório do produto está faltando
        if (missingFields.length > 0) {
            return NextResponse.json(
                {
                    error: "Campos obrigatórios ausentes.",
                    missingFields,
                },
                { status: 400 } // Bad Request
            );
        }

        // Pega o saldo atual do caixa
        const caixa = await prisma.caixa.findUnique({ where: { id: data.caixaId } });
        if (!caixa) {
            return NextResponse.json({ error: "Caixa não encontrado." }, { status: 404 });
        }

        // Atualiza o saldo com base no tipo de transação
        let novoSaldo;
        if (data.tipo === "SAIDA") {
            novoSaldo = parseFloat(caixa.saldo.toString()) - parseFloat(data.valor);
        } else if (data.tipo === "ENTRADA") {
            novoSaldo = parseFloat(caixa.saldo.toString()) + parseFloat(data.valor);
        } else if (data.tipo === "CORTESIA") {
            novoSaldo = parseFloat(caixa.saldo.toString());
        }


        // Atualiza o saldo do caixa
        await prisma.caixa.update({
            where: { id: data.caixaId },
            data: {
                saldo: novoSaldo,
            },
        });

        // Cria a transação
        const transacao = await prisma.transacao.create({
            data,
        });

        return new NextResponse(JSON.stringify(transacao), { status: 201 }); // Created
    } catch (error: any) {
        console.error('Erro ao criar transacao:', error.message || error, error.stack);
        return new NextResponse(
            JSON.stringify({ error: 'Erro interno do servidor', details: error.message }),
            { status: 500 }
        );
    }
}
