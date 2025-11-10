import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cleanPhone } from '@/utils/conversoes';
import fs from 'fs';
import path from 'path';
import { verifyToken } from '@/utils/verifyToken';

// Função auxiliar para logging
function logToFile(message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${message}${data ? '\n' + JSON.stringify(data, null, 2) : ''}\n`;
    
    // Garantir que o diretório de logs existe
    const logDir = path.join(process.cwd(), 'logs');
    if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir);
    }

    // Escrever no arquivo de log
    fs.appendFileSync(path.join(logDir, 'webhook.log'), logMessage);
    
    // Também tentar logar no console
    try {
        console.log(`[${timestamp}] ${message}`);
        if (data) {
            console.log(JSON.stringify(data, null, 2));
        }
    } catch (error) {
        // Ignorar erros de console
    }
}

export async function POST(request: Request) {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }
    try {
        const data = await request.json();
        logToFile('📥 Webhook recebido', data);

        // Processar mensagem recebida
        if (data.event === 'messages.upsert' || data.messageType) {
            // Ignorar mensagens enviadas pelo próprio sistema
            if (data.fromMe) {
                logToFile('⚠️ Ignorando mensagem enviada pelo sistema');
                return NextResponse.json({ success: true });
            }

            const telefone = data.sender?.replace('@s.whatsapp.net', '');
            if (!telefone) {
                logToFile('❌ Telefone não encontrado na mensagem');
                return NextResponse.json({ error: 'Telefone não encontrado' }, { status: 400 });
            }

            // Limpar telefone removendo caracteres especiais
            const telefoneLimpo = cleanPhone(telefone);

            // Determinar o tipo e conteúdo da mensagem
            let conteudo = 'Mídia';
            let messageType = data.messageType || 'conversation';
            let mediaUrl = null;

            logToFile('🔍 Estrutura da mensagem', {
                messageType,
                temImageMessage: !!data.imageMessage,
                temDataMessages: !!data.data?.messages,
                temMessageImage: !!data.message?.imageMessage,
                rawData: data
            });

            // Processar mensagem baseado no tipo
            if (messageType === 'conversation') {
                conteudo = data.conversation || 'Mensagem vazia';
            } else if (messageType === 'imageMessage' || data.imageMessage) {
                conteudo = 'Imagem';
                messageType = 'imageMessage';
                
                // Tentar diferentes caminhos possíveis para a URL da imagem
                const possibleUrls = [
                    data.imageMessage?.url,
                    data.data?.messages?.[0]?.message?.imageMessage?.url,
                    data.message?.imageMessage?.url,
                    data.data?.messages?.[0]?.imageMessage?.url
                ];

                logToFile('📸 Tentando encontrar URL da imagem', {
                    possibleUrls,
                    messageStructure: {
                        temImageMessage: !!data.imageMessage,
                        temDataMessages: !!data.data?.messages,
                        temMessageImage: !!data.message?.imageMessage
                    }
                });

                // Usar a primeira URL válida encontrada
                mediaUrl = possibleUrls.find(url => url);
            }

            logToFile('📥 Processando mensagem', {
                telefone: telefoneLimpo,
                tipo: messageType,
                conteudo: messageType === 'conversation' ? conteudo : 'Imagem',
                temMediaUrl: !!mediaUrl,
                mediaUrl
            });

            // Buscar ou criar conversa
            const conversa = await prisma.conversa.upsert({
                where: { telefone: telefoneLimpo },
                create: {
                    telefone: telefoneLimpo,
                    messageId: data.messageTimestamp?.toString() || Date.now().toString(),
                    pushName: data.pushName || null,
                    mensagens: {
                        create: {
                            conteudo,
                            tipo: 'RECEBIDA',
                            metadata: {
                                messageId: data.messageTimestamp?.toString() || Date.now().toString(),
                                timestamp: data.messageTimestamp || Date.now(),
                                status: 'received',
                                messageType,
                                ...(mediaUrl && { 
                                    mediaUrl,
                                    mediaType: 'image'
                                })
                            }
                        }
                    }
                },
                update: {
                    pushName: data.pushName || undefined,
                    mensagens: {
                        create: {
                            conteudo,
                            tipo: 'RECEBIDA',
                            metadata: {
                                messageId: data.messageTimestamp?.toString() || Date.now().toString(),
                                timestamp: data.messageTimestamp || Date.now(),
                                status: 'received',
                                messageType,
                                ...(mediaUrl && { 
                                    mediaUrl,
                                    mediaType: 'image'
                                })
                            }
                        }
                    }
                },
                include: {
                    mensagens: {
                        orderBy: { createdAt: 'desc' },
                        take: 1
                    }
                }
            });

            logToFile('✅ Mensagem processada', {
                conversaId: conversa.id,
                telefone: conversa.telefone,
                mensagemId: conversa.mensagens[0]?.id,
                tipo: messageType,
                conteudo: messageType === 'conversation' ? conteudo.substring(0, 50) : 'Imagem',
                temMediaUrl: !!mediaUrl,
                mediaUrl
            });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        logToFile('❌ Erro ao processar webhook', error);
        return NextResponse.json(
            { error: 'Erro ao processar webhook' },
            { status: 500 }
        );
    }
}

// Endpoint para verificar se o webhook está funcionando
export async function GET() {
    return NextResponse.json({ status: 'webhook is working' }, { status: 200 });
}