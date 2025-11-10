import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/utils/verifyToken';

export async function GET(request: Request) {
    const tokenValidation = await verifyToken(request);
    if (tokenValidation instanceof NextResponse) {
        return tokenValidation; // Retorna erro de token se houver
    }
    
    try {
        const { searchParams } = new URL(request.url);
        const ultimaAtualizacao = searchParams.get('ultimaAtualizacao');
        const telefone = searchParams.get('telefone');

        if (!ultimaAtualizacao) {
            return NextResponse.json(
                { error: 'Parâmetro ultimaAtualizacao é obrigatório' },
                { status: 400 }
            );
        }

        const dataUltimaAtualizacao = new Date(ultimaAtualizacao);
        // console.log('🔍 Buscando atualizações desde:', {
        //     ultimaAtualizacao: dataUltimaAtualizacao.toISOString(),
        //     telefone: telefone || 'todos'
        // });

        // Buscar conversas atualizadas com todas as mensagens
        const conversasAtualizadas = await prisma.conversa.findMany({
            where: {
                OR: [
                    { updatedAt: { gt: dataUltimaAtualizacao } },
                    { mensagens: { some: { createdAt: { gt: dataUltimaAtualizacao } } } }
                ],
                ...(telefone ? { telefone } : {})
            },
            include: {
                mensagens: {
                    orderBy: { createdAt: 'asc' } // Ordenar do mais antigo para o mais recente
                },
                usuario: {
                    select: {
                        nome: true,
                        telefone: true
                    }
                }
            }
        });

        // console.log('📥 Atualizações encontradas:', {
        //     conversasAtualizadas: conversasAtualizadas.length,
        //     conversas: conversasAtualizadas.map(c => ({
        //         id: c.id,
        //         telefone: c.telefone,
        //         totalMensagens: c.mensagens.length,
        //         ultimaMensagem: c.mensagens[c.mensagens.length - 1]?.conteudo
        //     }))
        // });

        // Processar conversas para incluir última mensagem
        const conversasProcessadas = conversasAtualizadas.map(conversa => {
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

        return NextResponse.json({
            conversas: conversasProcessadas
        });
    } catch (error) {
        console.error('❌ Erro ao buscar atualizações:', error);
        return NextResponse.json(
            { error: 'Erro ao buscar atualizações' },
            { status: 500 }
        );
    }
} 