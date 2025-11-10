import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cleanPhone } from '@/utils/conversoes';
import { verifyToken } from '@/utils/verifyToken';

export async function GET(request: Request) {
    const tokenValidation = await verifyToken(request);
    if (tokenValidation instanceof NextResponse) {
        return tokenValidation; // Retorna erro de token se houver
    }
    
    try {
        const { searchParams } = new URL(request.url);
        const telefone = searchParams.get('telefone');

        // Limpar telefone se fornecido
        const telefoneLimpo = telefone ? cleanPhone(telefone) : null;

        console.log('🔍 Buscando conversas:', { telefone: telefoneLimpo });

        // Buscar conversas
        const conversas = await prisma.conversa.findMany({
            where: telefoneLimpo ? {
                telefone: telefoneLimpo
            } : undefined,
            include: {
                usuario: true,
                mensagens: {
                    orderBy: {
                        createdAt: 'asc'
                    }
                }
            },
            orderBy: {
                updatedAt: 'desc'
            }
        });

        console.log('📥 Conversas encontradas:', {
            total: conversas.length,
            conversas: conversas.map(c => ({
                id: c.id,
                telefone: c.telefone,
                totalMensagens: c.mensagens.length,
                ultimaMensagem: c.mensagens[c.mensagens.length - 1]?.conteudo,
                ultimaData: c.mensagens[c.mensagens.length - 1]?.createdAt
            }))
        });

        // Processar conversas para incluir última mensagem
        const conversasProcessadas = conversas.map(conversa => {
            const ultimaMensagem = conversa.mensagens[conversa.mensagens.length - 1];
            return {
                ...conversa,
                ultimaMensagem: ultimaMensagem?.conteudo || null,
                ultimaData: ultimaMensagem?.createdAt || null,
                mensagens: conversa.mensagens.map(msg => ({
                    ...msg,
                    createdAt: msg.createdAt.toISOString()
                }))
            };
        });

        console.log('✅ Retornando conversas processadas:', {
            total: conversasProcessadas.length,
            primeiraConversa: conversasProcessadas[0] ? {
                id: conversasProcessadas[0].id,
                telefone: conversasProcessadas[0].telefone,
                ultimaMensagem: conversasProcessadas[0].ultimaMensagem,
                totalMensagens: conversasProcessadas[0].mensagens.length
            } : null
        });

        return NextResponse.json(conversasProcessadas);
    } catch (error) {
        console.error('❌ Erro ao buscar conversas:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar conversas' },
            { status: 500 }
        );
    }
}