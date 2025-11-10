import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/utils/verifyToken';
import { cleanPhone } from '@/utils/conversoes';  // Importa a função de limpeza

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
            return tokenValidation; // Retorna erro de token se houver
        }

        const user = await prisma.usuario.findUnique({
            where: { id: params.id },
            include: {
                endereco: true
            }
        });

        if (!user) {
            return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });

        }
        return NextResponse.json(user);
    } catch (error) {
        console.error(error);
        return NextResponse.error();
    }
}


export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    try {
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
          return tokenValidation; // Retorna erro de token se houver
        }

        const { id } = params;

        if (!id) {
            return NextResponse.json({ error: "ID do usuário é obrigatório." }, { status: 400 });
        }

        const data = await request.json();

        const existingUser = await prisma.usuario.findUnique({
            where: { id },
            include: { endereco: true },
        });

        if (!existingUser) {
            return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
        }

        const { endereco: enderecoData, ...usuarioData } = data; // Renomeado para enderecoData

        // Limpar telefone removendo caracteres especiais
        if (usuarioData.telefone) {
            usuarioData.telefone = cleanPhone(usuarioData.telefone);
        }

        // Verificar se o telefone já existe em outro usuário
        if (usuarioData.telefone && usuarioData.telefone !== existingUser.telefone) {
            console.log("Verificando telefone:", {
                novoTelefone: usuarioData.telefone,
                telefoneAtual: existingUser.telefone,
                usuarioId: id
            });
            
            const existingPhone = await prisma.usuario.findUnique({
                where: { telefone: usuarioData.telefone }
            });
            
            console.log("Telefone encontrado:", existingPhone);
            
            if (existingPhone && existingPhone.id !== id) {
                console.log("Conflito de telefone:", {
                    existingPhoneId: existingPhone.id,
                    existingPhoneIdType: typeof existingPhone.id,
                    currentUserId: id,
                    currentUserIdType: typeof id,
                    areEqual: existingPhone.id === id,
                    areEqualStrict: existingPhone.id !== id
                });
                return NextResponse.json({ error: "Este telefone já está cadastrado para outro usuário." }, { status: 400 });
            }
        }

        // Verificar se o email já existe em outro usuário
        if (usuarioData.email && usuarioData.email !== existingUser.email) {
            console.log("Verificando email:", {
                novoEmail: usuarioData.email,
                emailAtual: existingUser.email,
                usuarioId: id
            });
            
            const existingEmail = await prisma.usuario.findUnique({
                where: { email: usuarioData.email }
            });
            
            console.log("Email encontrado:", existingEmail);
            
            if (existingEmail && existingEmail.id !== id) {
                console.log("Conflito de email:", {
                    existingEmailId: existingEmail.id,
                    existingEmailIdType: typeof existingEmail.id,
                    currentUserId: id,
                    currentUserIdType: typeof id,
                    areEqual: existingEmail.id === id,
                    areEqualStrict: existingEmail.id !== id
                });
                return NextResponse.json({ error: "Este email já está cadastrado para outro usuário." }, { status: 400 });
            }
        }

        // Verificar se o CPF já existe em outro usuário
        if (usuarioData.cpf && usuarioData.cpf !== existingUser.cpf) {
            console.log("Verificando CPF:", {
                novoCpf: usuarioData.cpf,
                cpfAtual: existingUser.cpf,
                usuarioId: id
            });
            
            const existingCpf = await prisma.usuario.findUnique({
                where: { cpf: usuarioData.cpf }
            });
            
            console.log("CPF encontrado:", existingCpf);
            
            if (existingCpf && existingCpf.id !== id) {
                console.log("Conflito de CPF:", {
                    existingCpfId: existingCpf.id,
                    existingCpfIdType: typeof existingCpf.id,
                    currentUserId: id,
                    currentUserIdType: typeof id,
                    areEqual: existingCpf.id === id,
                    areEqualStrict: existingCpf.id !== id
                });
                return NextResponse.json({ error: "Este CPF já está cadastrado para outro usuário." }, { status: 400 });
            }
        }

        // Atualizar dados do usuário, se fornecidos
        const updatedUser = await prisma.usuario.update({
            where: { id },
            data: usuarioData,
            include: { endereco: true },
        });

        // Atualizar ou criar endereço
        if (enderecoData) {
            let enderecoId;
            if (existingUser.endereco) {
                // Atualizar endereço existente
                const enderecoAtualizado = await prisma.endereco.update({
                    where: { id: existingUser.endereco.id },
                    data: enderecoData,
                });
                enderecoId = enderecoAtualizado.id;
            } else {
                // Criar novo endereço
                const novoEndereco = await prisma.endereco.create({
                    data: {
                        ...enderecoData,
                        usuarioId: id,
                    },
                });
                enderecoId = novoEndereco.id;
            }

            // Atualizar pedidos pendentes e em preparo com o novo endereço
            await prisma.pedido.updateMany({
                where: {
                    usuarioId: id,
                    status: {
                        in: ['PENDENTE', 'EM_PREPARO']
                    }
                },
                data: {
                    enderecoId: enderecoId
                }
            });
        }

        // Buscar os dados atualizados do usuário, incluindo o endereço
        const userWithUpdatedAddress = await prisma.usuario.findUnique({
            where: { id },
            include: { endereco: true },
        });

        return NextResponse.json(userWithUpdatedAddress, { status: 200 });
    } catch (error: any) {
        console.error("Erro ao atualizar usuário:", error.message || error, error.stack);
        return new NextResponse(
            `Erro interno do servidor: ${error.message}\nStack: ${error.stack}`,
            { status: 500 }
        );
    }
}


export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    console.log("Parâmetro recebido na API:", params);

    try {
        // Verificação de token (caso necessário)
        const tokenValidation = await verifyToken(request);
        if (tokenValidation instanceof NextResponse) {
          return tokenValidation; // Retorna erro de token se houver
        }

        const existingUser = await prisma.usuario.findUnique({
            where: { id: params.id },
            include: {
                endereco: true,
                pedidos: true,
            }
        });

        if (!existingUser) {
            return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
        }

        console.log(`Usuário encontrado: ${existingUser.id}`);

        // Excluir o endereço relacionado ao usuário (se existir)
        if (existingUser.endereco) {
            await prisma.endereco.delete({
                where: { id: existingUser.endereco.id }
            });
            console.log(`Endereço do usuário ${existingUser.id} excluído.`);
        }

        // Excluir pedidos relacionados ao usuário
        if (existingUser.pedidos.length > 0) {
            await prisma.pedido.deleteMany({
                where: { usuarioId: existingUser.id }
            });
            console.log(`Pedidos do usuário ${existingUser.id} excluídos.`);
        }

        // Excluir o usuário
        await prisma.usuario.delete({
            where: { id: params.id }
        });

        return NextResponse.json({ message: 'Usuário deletado com sucesso' });
    } catch (error) {
        console.error(error);
        return NextResponse.error();
    }
}