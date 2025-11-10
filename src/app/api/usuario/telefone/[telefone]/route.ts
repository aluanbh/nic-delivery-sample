import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/utils/verifyToken';
import { cleanPhone } from '@/utils/conversoes';

export async function GET(request: Request, props: { params: Promise<{ telefone: string }> }) {
    const params = await props.params;
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }

        await params;

        // Limpar telefone removendo caracteres especiais
        const telefoneLimpo = cleanPhone(params.telefone);

        const user = await prisma.usuario.findUnique({
            where: {
                telefone: telefoneLimpo,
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