import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/utils/verifyToken';

export async function GET(request: Request, props: { params: Promise<{ cpf: string }> }) {
    const params = await props.params;
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }

        await params;

        const user = await prisma.usuario.findUnique({
            where: {
                cpf: params.cpf,
            },
            include: {
                endereco: true
            }
        });

        if (user) {
            return NextResponse.json(user);
        } else {
            return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
        }
    } catch (error) {
        console.error(error);
        return NextResponse.error();
    }
}