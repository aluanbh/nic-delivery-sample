import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
const API_KEY = process.env.EVOLUTION_API_KEY;

export async function POST(request: Request) {
  const body = await request.json();
    
  if (!body.instanceName || !body.number || !body.integration) {
    return NextResponse.json(
      { error: 'Campos obrigatórios não fornecidos' },
      { status: 400 }
    );
  }

  
  const instance = await prisma.evolutionInstance.findUnique({
    where: { instanceName: body.instanceName }
  });

  if (instance) {
    return NextResponse.json(
      { error: 'Já existe uma instância com este nome' },
      { status: 409 }
    );
  }

  try {
 
    const response = await fetch(`${EVOLUTION_API_URL}/instance/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': API_KEY || ''
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: errorData.message || 'Erro ao criar instância na API Evolution' },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Salvar no banco de dados
    await prisma.evolutionInstance.create({
      data: {
        instanceName: data.instance.instanceName,
        number: body.number,
        instanceId: data.instance.instanceId,
        integration: data.instance.integration,
        status: data.instance.status,
        hash: data.hash,
        webhookWaBusiness: data.instance.webhookWaBusiness,
        accessTokenWaBusiness: data.instance.accessTokenWaBusiness,
        settings: data.settings,
        webhook: data.webhook,
        websocket: data.websocket,
        rabbitmq: data.rabbitmq,
        sqs: data.sqs
      }
    });

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Erro ao criar instância:', error);
    
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Erro ao processar os dados enviados' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { 
        error: 'Erro interno do servidor',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
      const instances = await prisma.evolutionInstance.findMany();

      if (!instances) {
          return NextResponse.json({ error: 'Nenhuma conexão encontrada' }, { status: 404 });
      }
      return NextResponse.json(instances);
  } catch (error: any) {
      console.error('Erro ao buscar conexões do WhatsApp:', error);
      return NextResponse.json({ error: 'Erro ao buscar conexões do WhatsApp' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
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

        // Excluir a instância no Evolution API
        const response = await fetch(`${EVOLUTION_API_URL}/instance/delete/${instanceName}`, {
            method: 'DELETE',
            headers: {
                'apikey': API_KEY || ''
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            return NextResponse.json(
                { error: errorData.message || 'Erro ao excluir a instância' },
                { status: response.status }
            );
        }

        // Excluir do banco de dados
        await prisma.evolutionInstance.delete({
            where: { instanceName }
        });

        return NextResponse.json({ message: 'Instância excluída com sucesso' });
    } catch (error: any) {
        console.error('Erro ao excluir a instância:', error);
        return NextResponse.json({ 
            error: 'Erro ao excluir a instância',
            details: error.message 
        }, { status: 500 });
    }
}
