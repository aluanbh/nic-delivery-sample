import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import * as jose from 'jose';

let privateRoutes = [
    '/dashboard',
    '/usuarios',
    '/produtos',
    '/pedidos',
    '/vendas',
    '/caixa',
    '/configuracoes'
];

export async function middleware(req: NextRequest) {
    const token = req.cookies.get('token')?.value;
    const loginUrl = new URL('/login', req.url);

    // Se o token estiver ausente, redireciona para a página de login
    if (!token) {
        console.log('Middleware: Token ausente. Redirecionando para login.');

        if (privateRoutes.some(route => req.nextUrl.pathname.startsWith(route))) {
            return NextResponse.redirect(loginUrl);
        }
        return NextResponse.next();
    }

    try {
        // Verificar a validade do token
        const secret = new TextEncoder().encode(process.env.JWT_SECRET);
        await jose.jwtVerify(token, secret);  // Valida o token

        console.log('Middleware: Token válido.');

        // Se acessar a página principal '/', redireciona para o dashboard
        if (req.nextUrl.pathname === '/') {
            return NextResponse.redirect(new URL('/dashboard', req.url));
        }

        return NextResponse.next();
    } catch (error) {
        console.error('Middleware: Token inválido ou expirado.', error);
        // Se o token for inválido ou expirado, redireciona para o login
        return NextResponse.redirect(loginUrl);
    }
}

// Configurar quais caminhos o middleware deve interceptar
export const config = {
    matcher: [
        '/dashboard/:path*',
        '/usuarios/:path*',
        '/produtos/:path*',
        '/pedidos/:path*',
        '/vendas/:path*',
        '/caixa/:path*',
        '/configuracoes/:path*',
        '/',
    ],
};
