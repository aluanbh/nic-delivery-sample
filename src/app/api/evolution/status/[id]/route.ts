import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
const API_KEY = process.env.EVOLUTION_API_KEY;

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;

    try {
      // Primeiro, verificar se a instância existe no banco de dados
      const instance = await prisma.evolutionInstance.findUnique({
        where: { id: params.id },
      });
  
      if (!instance) {
        return NextResponse.json({ error: 'Instância não encontrada' }, { status: 404 });
      }
  
      // Conectar com a instância no Evolution API
      const response = await fetch(`${EVOLUTION_API_URL}/instance/connectionState/${instance.instanceName}`, {
        method: 'GET',
        headers: {
          'apikey': API_KEY || ''
        }
      });
  
      if (!response.ok) {
        const errorData = await response.json();
        return NextResponse.json(
          { error: errorData.message || 'Erro ao conectar com a instância' },
          { status: response.status }
        );
      }
  
      const data = await response.json();

      await prisma.evolutionInstance.update({
        where: { id: params.id },
        data: { 
          status: data.instance?.state || instance.status
        }
      });
  
      return NextResponse.json(data);
    } catch (error: any) {
      console.error('Erro ao conectar com a instância:', error);
      return NextResponse.json({ 
        error: 'Erro ao conectar com a instância',
        details: error.message 
      }, { status: 500 });
    }
  } 