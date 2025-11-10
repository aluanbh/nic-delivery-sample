// src/app/api/usuarios/route.ts
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { verifyToken } from '@/utils/verifyToken';  // Importa a função
import { cleanPhone } from '@/utils/conversoes';  // Importa a função de limpeza

// Função para buscar usuários
export async function GET(request: Request) {
    const tokenValidation = await verifyToken(request);
    if (tokenValidation instanceof NextResponse) {
        return tokenValidation; // Retorna erro de token se houver
    }

    try {
        const user = await prisma.usuario.findMany();
        if (!user) {
            return new NextResponse('Usuário não encontrado', { status: 404 });
        }

        user.sort((a, b) => {
            if (a.nome < b.nome) {
                return -1;
            }
            if (a.nome > b.nome) {
                return 1;
            }
            return 0;
        });
        //setar password como null
        user.forEach((user) => {
            user.password = null;
        });

        //retornar apenas usuarios status true
        const userFinal = await user.filter((user) => user.status === true);
        return NextResponse.json(userFinal);
    } catch (error: any) {
        console.error('Erro ao buscar dados do usuário:', error.message || error, error.stack);
        return new NextResponse(`Erro interno do servidor: ${error.message}\nStack: ${error.stack}`, { status: 500 });
    }
}

// Função para criar um usuário
export async function POST(request: Request) {
    const tokenValidation = await verifyToken(request);
    if (tokenValidation instanceof NextResponse) {
        return tokenValidation; // Retorna erro de token se houver
    }

    let cpf = null;

    try {
        const data = await request.json();

        // Limpar telefone removendo caracteres especiais
        if (data.telefone) {
            data.telefone = cleanPhone(data.telefone);
        }

        if (data.cpf && data.cpf.length > 5) {
            cpf = await prisma.usuario.findFirst({
                where: { cpf: data.cpf },
            });
        }

        const telefone = await prisma.usuario.findFirst({
            where: { telefone: data.telefone },
        });

        if (cpf && cpf !== null) {
            return NextResponse.json({ error: 'CPF já cadastrado' }, { status: 409 });
        }

        if (telefone) {
            return NextResponse.json({ error: 'Telefone já cadastrado' }, { status: 409 });
        }

        // Campos obrigatórios do usuário
        const requiredFields = ["nome", "telefone", "tipo"];
        const missingFields = requiredFields.filter((field) => !data[field]);


        // Verificar se algum campo obrigatório do usuário está faltando
        if (missingFields.length > 0) {
            return NextResponse.json(
                {
                    error: "Campos obrigatórios ausentes.",
                    missingFields,
                },
                { status: 400 } // Bad Request
            );
        }

        // Verificar se o endereço está presente
        if (!data.endereco) {
            return NextResponse.json(
                {
                    error: "É necessário informar um endereço.",
                },
                { status: 400 }
            );
        }

        // Campos obrigatórios do endereço
        const enderecoRequiredFields = ["rua", "numero", "bairro"];
        const missingEnderecoFields = enderecoRequiredFields.filter(
            (field) => !data.endereco[field]
        );

        // Verificar se o endereço está incompleto
        if (missingEnderecoFields.length > 0) {
            return NextResponse.json(
                {
                    error: "O endereço possui campos obrigatórios ausentes.",
                    missingEnderecoFields,
                },
                { status: 400 }
            );
        }

        // Verificar se a senha foi fornecida e criptografá-la com bcrypt
        if (data.password) {
            const salt = await bcrypt.genSalt(10); // Gerar o salt
            const hashedPassword = await bcrypt.hash(data.password, salt); // Criptografar a senha

            // Substituir a senha original pela senha criptografada
            data.password = hashedPassword;
        }

        // Criar o usuário e endereço no banco de dados
        const { endereco } = data;
        const user = await prisma.usuario.create({
            data: {
                cpf: data.cpf ? data.cpf : null,
                email: data.email ? data.email : null,
                nome: data.nome,
                telefone: data.telefone,
                tipo: data.tipo,
                status: true,
                password: data.password,
                endereco: {
                    create: endereco,
                },
            },
            include: { endereco: true }, // Incluir o endereço na resposta
        });

        return NextResponse.json(user, { status: 201 });

    } catch (error: any) {
        console.error('Erro ao criar usuário:', error.message || error, error.stack);
        return new NextResponse(
            `Erro interno do servidor: ${error.message}\nStack: ${error.stack}`,
            { status: 500 }
        );
    }
}