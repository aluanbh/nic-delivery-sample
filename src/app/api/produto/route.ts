
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/utils/verifyToken';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }

        const produto = await prisma.produto.findMany({
        });

        if (!produto) {
            return new NextResponse('Produto não encontrado', { status: 404 });
        }

        //ordernar primeiro por status e depois por nome
        produto.sort((a, b) => {
            if (a.status === null || b.status === null) {
                return 0;
            }
            if (a.status < b.status) {
                return 1;
            }
            if (a.status > b.status) {
                return -1;
            }
            if (a.nome < b.nome) {
                return -1;
            }
            if (a.nome > b.nome) {
                return 1;
            }
            return 0;
        });

        const produtoFinal = await produto.filter((produto) => produto.deletedAt === null);

        return NextResponse.json(produtoFinal);
    } catch (error: any) {
        console.error('Erro ao buscar dados do produto:', error.message || error, error.stack);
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
        const nome = await prisma.produto.findFirst({
            where: {
                nome: data.nome,
            },
        });

        if (nome) {
            return NextResponse.json({ error: 'Produto já cadastrado' }, { status: 409 });
        }

        // Campos obrigatórios do produto
        const requiredFields = ["nome", "precoCusto", "precoVenda", "quantidade"];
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

        // Criar o produto no banco de dados
        const produto = await prisma.produto.create({
            data: data,
        });


        return NextResponse.json(produto, { status: 200 });

    } catch (error: any) {
        console.error('Erro ao criar produto:', error.message || error, error.stack);
        return new NextResponse(
            `Erro interno do servidor: ${error.message}\nStack: ${error.stack}`,
            { status: 500 }
        );
    }
}

