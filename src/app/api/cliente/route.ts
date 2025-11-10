// src/app/api/usuarios/route.ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { verifyToken } from '@/utils/verifyToken';  // Importa a função

// Função para buscar usuários
export async function GET(request: Request) {
    const tokenValidation = await verifyToken(request);
    if (tokenValidation instanceof NextResponse) {
        return tokenValidation; // Retorna erro de token se houver
    }

    try {
        const clientes = await prisma.usuario.findMany(
            {
                select: {
                    id: true,
                    telefone: true,
                    nome: true,
                },
                where: {
                    status: true,
                    tipo: 'CLIENTE',
                },
            }
        );
        if (!clientes) {
            return new NextResponse('Cliente não encontrado', { status: 404 });
        }

        clientes.sort((a, b) => {
            if (a.nome < b.nome) {
                return -1;
            }
            if (a.nome > b.nome) {
                return 1;
            }
            return 0;
        });


        return NextResponse.json(clientes);
    } catch (error: any) {
        console.error('Erro ao buscar dados de clientes:', error.message || error, error.stack);
        return new NextResponse(`Erro interno do servidor: ${error.message}\nStack: ${error.stack}`, { status: 500 });
    }
}

