import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
const API_KEY = process.env.EVOLUTION_API_KEY;

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const { id } = params;

    if (!id) {
        return NextResponse.json({ error: "ID do usuário é obrigatório." }, { status: 400 });
    }
    const data = await request.json();

    const instance = await prisma.evolutionInstance.findUnique({
      where: { id: params.id },
    });

    if (!instance) {
      return NextResponse.json({ error: 'Instância não encontrada' }, { status: 404 });
    }

    //se data.inteligencia for desligada, chamar api evolutionInstance/setIAOff
    if (data.inteligencia === false) {
      console.log('desligando ia');
      const datapost = {
        "websocket": {
          "enabled": true
        }
      }
      const response = await fetch(`${EVOLUTION_API_URL}/websocket/set/${instance.instanceName}`, {
        method: 'POST',
        headers: {
          'apikey': API_KEY || ''
        },
        body: JSON.stringify(datapost)

      });
      if (!response.ok) {
        const errorData = await response.json();
        return NextResponse.json(
          { error: errorData.message || 'Erro ao conectar com a instância no websocket' },
          { status: response.status }
        );
      }
    } else {
      console.log('ligando ia');
      const datapost = {
        "websocket": {
          "enabled": false
        }
      }
      const response = await fetch(`${EVOLUTION_API_URL}/websocket/set/${instance.instanceName}`, {
        method: 'POST',
        headers: {
          'apikey': API_KEY || ''
        },
        body: JSON.stringify(datapost)

      });
      if (!response.ok) {
        const errorData = await response.json();
        return NextResponse.json(
          { error: errorData.message || 'Erro ao conectar com a instância no websocket' },
          { status: response.status }
        );
      }
    }
    try {
      const instance = await prisma.evolutionInstance.update({
        where: { id: params.id },
        data: data 
      });

      return NextResponse.json(instance); 
    } catch (error) {
      console.error('Erro na alteração da instancia:', error);
      return NextResponse.json({ error: 'Erro ao definir IA da instancia' }, { status: 500 });
    }
  }
