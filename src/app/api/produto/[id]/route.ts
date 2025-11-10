import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/utils/verifyToken';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }

        const produto = await prisma.produto.findUnique({
            where: { id: params.id },
        });

        if (!produto) {
            return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404 });

        }
        return NextResponse.json(produto);
    } catch (error) {
        console.error(error);
        return NextResponse.error();
    }
}


export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }

        const body = await request.json();
        const produto = await prisma.produto.update({
            where: { id: params.id },
            data: body,
        });

        return NextResponse.json(produto);
    } catch (error) {
        console.error(error);
        return NextResponse.error();
    }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }

        await prisma.produto.delete({
            where: { id: params.id },
        });

        return NextResponse.json({ message: 'Produto deletado' });
    } catch (error) {
        console.error(error);
        return NextResponse.error();
    }
}