import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
const API_KEY = process.env.EVOLUTION_API_KEY;

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const instanceName = searchParams.get('instanceName');

    if (!instanceName) {
        return NextResponse.json({ error: 'Nome da instância é obrigatório' }, { status: 400 });
    }

    try {
        // Primeiro, verificar se a instância existe no banco de dados
        const instance = await prisma.evolutionInstance.findUnique({
            where: { instanceName }
        });

        if (!instance) {
            return NextResponse.json({ error: 'Instância não encontrada' }, { status: 404 });
        }

        // Desconectar a instância no Evolution API
        const response = await fetch(`${EVOLUTION_API_URL}/instance/logout/${instanceName}`, {
            method: 'DELETE',
            headers: {
                'apikey': API_KEY || ''
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            return NextResponse.json(
                { error: errorData.message || 'Erro ao desconectar a instância' },
                { status: response.status }
            );
        }

        const data = await response.json();

        // Atualizar o status no banco de dados
        await prisma.evolutionInstance.update({
            where: { instanceName },
            data: { 
                status: 'disconnected'
            }
        });

        return NextResponse.json(data);
    } catch (error: any) {
        console.error('Erro ao desconectar a instância:', error);
        return NextResponse.json({ 
            error: 'Erro ao desconectar a instância',
            details: error.message 
        }, { status: 500 });
    }
} 