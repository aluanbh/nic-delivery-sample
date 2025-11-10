import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { enviarMensagemWhatsApp } from '@/lib/whatsapp';
import { cleanPhone } from '@/utils/conversoes';
import { verifyToken } from '@/utils/verifyToken';

export async function POST(request: Request) {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
    try {
        const body = await request.json();
        console.log('📥 Recebendo requisição de envio:', { 
            telefone: body.telefone ? '***' + body.telefone.slice(-4) : undefined,
            tamanhoMensagem: body.mensagem?.length
        });

        const { telefone, mensagem } = body;

        // Limpar telefone removendo caracteres especiais
        const telefoneLimpo = cleanPhone(telefone);

        if (!telefoneLimpo || !mensagem) {
            console.error('❌ Dados inválidos:', { 
                temTelefone: !!telefoneLimpo, 
                temMensagem: !!mensagem 
            });
            return NextResponse.json(
                { error: 'Telefone e mensagem são obrigatórios' },
                { status: 400 }
            );
        }

        // Validar formato do telefone
        if (telefoneLimpo.length < 10 || telefoneLimpo.length > 13) {
            console.error('❌ Telefone inválido:', { 
                telefone: '***' + telefoneLimpo.slice(-4),
                tamanho: telefoneLimpo.length 
            });
            return NextResponse.json(
                { error: 'Formato de telefone inválido' },
                { status: 400 }
            );
        }

        console.log('📤 Enviando mensagem via WhatsApp...', { 
            telefone: '***' + telefoneLimpo.slice(-4)
        });

        // Enviar mensagem via WhatsApp
        const resultado = await enviarMensagemWhatsApp(telefoneLimpo, mensagem);
        
        if (!resultado.success) {
            console.error('❌ Erro ao enviar mensagem:', {
                error: resultado.error,
                telefone: '***' + telefoneLimpo.slice(-4)
            });
            return NextResponse.json(
                { error: resultado.error || 'Erro ao enviar mensagem' },
                { status: 500 }
            );
        }

        // Gerar um ID único para a mensagem
        const messageId = resultado.data?.key?.id || Date.now().toString();

        console.log('💾 Salvando mensagem no banco...', {
            telefone: '***' + telefoneLimpo.slice(-4),
            messageId
        });

        try {
            // Salvar mensagem no banco
            const conversa = await prisma.conversa.upsert({
                where: { telefone: telefoneLimpo },
                create: {
                    telefone: telefoneLimpo,
                    messageId,
                    mensagens: {
                        create: {
                            conteudo: mensagem,
                            tipo: 'ENVIADA',
                            metadata: {
                                messageId,
                                timestamp: Date.now(),
                                status: 'sent',
                                messageType: 'conversation'
                            }
                        }
                    }
                },
                update: {
                    messageId,
                    mensagens: {
                        create: {
                            conteudo: mensagem,
                            tipo: 'ENVIADA',
                            metadata: {
                                messageId,
                                timestamp: Date.now(),
                                status: 'sent',
                                messageType: 'conversation'
                            }
                        }
                    }
                },
                include: {
                    mensagens: {
                        orderBy: { createdAt: 'desc' },
                        take: 1,
                        select: {
                            id: true,
                            conteudo: true,
                            tipo: true,
                            createdAt: true,
                            metadata: true
                        }
                    }
                }
            });

            // Buscar a mensagem recém-criada
            const mensagemEnviada = await prisma.mensagem.findFirst({
                where: {
                    conversaId: conversa.id,
                    metadata: {
                        path: ['messageId'],
                        equals: messageId
                    }
                },
                include: {
                    conversa: {
                        select: {
                            id: true,
                            telefone: true,
                            pushName: true,
                            usuario: {
                                select: {
                                    nome: true,
                                    telefone: true
                                }
                            }
                        }
                    }
                }
            });

            if (!mensagemEnviada) {
                throw new Error('Mensagem não encontrada após salvar');
            }

            console.log('✅ Mensagem enviada e salva com sucesso:', {
                conversaId: conversa.id,
                telefone: '***' + telefone.slice(-4),
                mensagemId: mensagemEnviada.id
            });

            return NextResponse.json({ 
                success: true, 
                mensagem: {
                    ...mensagemEnviada,
                    createdAt: mensagemEnviada.createdAt.toISOString()
                }
            });
        } catch (dbError) {
            console.error('❌ Erro ao salvar mensagem no banco:', dbError);
            return NextResponse.json(
                { error: 'Erro ao salvar mensagem no banco de dados' },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error('❌ Erro ao processar envio de mensagem:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Erro ao enviar mensagem' },
            { status: 500 }
        );
    }
}