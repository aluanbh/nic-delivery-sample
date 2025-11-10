import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatPhoneToEvolution } from '@/lib/utils';

const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
const API_KEY = process.env.EVOLUTION_API_KEY;

export async function POST(request: Request) {
  try {
    // Buscar uma instância ativa no banco de dados
    const activeInstance = await prisma.evolutionInstance.findFirst({
      where: {
        status: 'open'
      }
    });

    if (!activeInstance) {
      return NextResponse.json(
        { error: 'Nenhuma instância ativa encontrada' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { number, text } = body;

    console.log('number', number);
    console.log('text', text);

    if (!number || !text) {
      return NextResponse.json(
        { error: 'Número e texto são obrigatórios' },
        { status: 400 }
      );
    }

    const formattedText = text;
    const formattedNumber = formatPhoneToEvolution(number);

    console.log('formattedNumber', formattedNumber);

    // Enviar mensagem através da API do Evolution
    const response = await fetch(
      `${EVOLUTION_API_URL}/message/sendText/${activeInstance.instanceName}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': API_KEY || ''
        },
        body: JSON.stringify({
          number: formattedNumber,
          text: formattedText
        })
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: errorData.message || 'Erro ao enviar mensagem' },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Erro ao enviar mensagem:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao enviar mensagem',
        details: error.message 
      },
      { status: 500 }
    );
  }
} 