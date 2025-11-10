import { prisma } from "./prisma";
import { formatPhoneToEvolution } from '@/lib/utils';

interface EnvioResultado {
    success: boolean;
    error?: string;
    data?: any;
}

export async function enviarMensagemWhatsApp(telefone: string, mensagem: string): Promise<EnvioResultado> {
    try {
        console.log('🔍 Buscando instância ativa do WhatsApp...');
        
        // Buscar instância ativa
        const instancia = await prisma.evolutionInstance.findFirst({
            where: { status: 'open' }
        });

        if (!instancia) {
            console.error('❌ Nenhuma instância ativa encontrada');
            return {
                success: false,
                error: 'Nenhuma instância do WhatsApp está ativa'
            };
        }

        // Formatar telefone usando a mesma função do envio massivo
        const telefoneFormatado = formatPhoneToEvolution(telefone);

        console.log('📤 Enviando mensagem via Evolution API...', {
            instancia: instancia.instanceName,
            telefone: '***' + telefone.slice(-4)
        });

        // Enviar mensagem via Evolution API usando o mesmo formato do envio massivo
        const response = await fetch(`${process.env.EVOLUTION_API_URL}/message/sendText/${instancia.instanceName}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': process.env.EVOLUTION_API_KEY || ''
            },
            body: JSON.stringify({
                number: telefoneFormatado,
                text: mensagem
            })
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            console.error('❌ Erro na resposta da Evolution API:', {
                status: response.status,
                statusText: response.statusText,
                data
            });
            return {
                success: false,
                error: data?.message || 'Erro ao enviar mensagem via WhatsApp'
            };
        }

        console.log('✅ Mensagem enviada com sucesso:', {
            messageId: data?.key?.id,
            telefone: '***' + telefone.slice(-4)
        });

        return {
            success: true,
            data
        };
    } catch (error) {
        console.error('❌ Erro ao enviar mensagem:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Erro ao enviar mensagem'
        };
    }
} 