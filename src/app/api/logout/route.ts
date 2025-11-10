import { NextResponse } from 'next/server';

export async function POST() {
    const cookieOptions = [
        'token=',
        'Path=/',
        'HttpOnly',
        'SameSite=Strict',
        `Max-Age=0`, // Expira imediatamente
        process.env.NODE_ENV === 'production' ? 'Secure' : '', // Apenas em produção
    ].filter(Boolean); // Remove valores vazios

    const response = new NextResponse('Logout bem-sucedido!', { status: 200 });
    response.headers.set('Set-Cookie', cookieOptions.join('; '));

    return response;
}
