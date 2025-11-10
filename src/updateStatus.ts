const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateStatus() {
    try {
        const updated = await prisma.pedido.updateMany({
            where: {
                dataEntrega: {
                    lt: new Date('2024-12-28'),
                },
            },
            data: {
                status: 'ENTREGUE',
            },
        });

        console.log(`Total de registros atualizados: ${updated.count}`);
    } catch (error) {
        console.error('Erro ao atualizar pedidos:', error);
    } finally {
        await prisma.$disconnect();
    }
}

updateStatus();
