// src/utils/verifyToken.ts
import * as jose from 'jose';
import { NextResponse } from 'next/server';

// Função para verificar o token nos cookies
export async function verifyToken(req: Request) {
    const cookieHeader = req.headers.get('cookie');
    const token = cookieHeader?.split('; ').find(row => row.startsWith('token='))?.split('=')[1];

    if (!token) {
        return new NextResponse('Token ausente', { status: 401 });
    }

    try {
        const secret = new TextEncoder().encode(process.env.JWT_SECRET);
        const decoded = await jose.jwtVerify(token, secret); // Valida o token
        return decoded;
    } catch (error) {
        console.error('Token inválido ou expirado', error);
        return new NextResponse('Token inválido ou expirado', { status: 401 });
    }
}
