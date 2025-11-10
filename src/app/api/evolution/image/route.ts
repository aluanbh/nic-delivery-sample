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

    const formData = await request.formData();
    const number = formData.get('number') as string;
    const file = formData.get('image') as File;


    let mediatype = '';
    if (file) {
      if (file.type.startsWith('image/')) {
        mediatype = 'image';
      } else if (file.type.startsWith('video/')) {
        mediatype = 'video';
      } else {
        return NextResponse.json(
          { error: 'Tipo de arquivo não suportado. Envie imagem ou vídeo.' },
          { status: 400 }
        );
      }
    }

    console.log('Dados recebidos:', {
      number,
      file: file ? {
        name: file.name,
        type: file.type,
        size: file.size
      } : null,
      mediatype
    });

    if (!number || !file) {
      console.log('Erro: Campos obrigatórios não fornecidos', { number, file });
      return NextResponse.json(
        { error: 'Número e Imagem são obrigatórios' },
        { status: 400 }
      );
    }

    const formattedNumber = formatPhoneToEvolution(number);

    // Criar um novo FormData para enviar para a API do Evolution
    const evolutionFormData = new FormData();
    evolutionFormData.append('number', formattedNumber);
    evolutionFormData.append('file', file);
    evolutionFormData.append('mediatype', mediatype);

    console.log('Enviando para Evolution API:', {
      url: `${EVOLUTION_API_URL}/message/sendMedia/${activeInstance.instanceName}`,
      headers: {
        'apikey': API_KEY ? '***' : 'não definido'
      },
      formData: {
        number: formattedNumber,
        file: {
          name: file.name,
          type: file.type,
          size: file.size
        },
        mediatype
      }
    });

    // Enviar mensagem através da API do Evolution
    const response = await fetch(
      `${EVOLUTION_API_URL}/message/sendMedia/${activeInstance.instanceName}`,
      {
        method: 'POST',
        headers: {
          'apikey': API_KEY || ''
        },
        body: evolutionFormData
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Erro na resposta da Evolution API:', errorData);
      return NextResponse.json(
        { error: errorData.message || 'Erro ao enviar mensagem' },
        { status: response.status }
      );
    }

    const data = await response.json();


    console.log('Resposta da Evolution API:', data);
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