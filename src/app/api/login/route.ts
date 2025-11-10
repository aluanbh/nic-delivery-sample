import * as jose from 'jose';
import bcrypt from 'bcrypt';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
    try {
        const data = await request.json();
        const { email, password } = data;

        // Buscar o usuário no banco de dados
        const user = await prisma.usuario.findUnique({ where: { email } });
        if (!user || !user.password) {
            return NextResponse.json({ error: 'Credenciais inválidas' }, { status: 401 });
        }

        //verifica se o usuário está ativo
        if (!user.status) {
            return NextResponse.json({ error: 'Usuário desativado' }, { status: 401 });
        }

        // Verificar a senha
        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return NextResponse.json({ error: 'Credenciais inválidas' }, { status: 401 });
        }

        // Gerar o token JWT
        const secret = new TextEncoder().encode(process.env.JWT_SECRET);
        const userPayload = {
            id: user.id,
            email: user.email,
            nome: user.nome,
            cpf: user.cpf,
            telefone: user.telefone,
            tipo: user.tipo
        };
        const token = await new jose.SignJWT(userPayload)
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('7d')
            .sign(secret);

        // Configurar o cookie
        const response = NextResponse.json({ message: 'Login bem-sucedido!', userPayload }, { status: 200 });
        response.cookies.set('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/',
            maxAge: 60 * 60 * 2, // 2 horas
        });

        return response;
    } catch (error: any) {
        console.error(error);
        return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
    }
}
