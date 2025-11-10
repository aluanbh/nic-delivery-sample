export function maskPhones(phone: string): string {
    const cleanPhone = phone.replace(/\D/g, "").replace(/\s/g, "")
    if (cleanPhone.length === 11) {
        return cleanPhone.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3")
    } else {
        return cleanPhone.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3")
    }
}

export function tipoUsuario(tipo: string): string {
    switch (tipo) {
        case "ADMINISTRADOR":
            return "Administrador";
        case "CLIENTE":
            return "Cliente";
        case "ENTREGADOR":
            return "Entregador";
        default:
            return "Desconhecido";
    }
}

export function tipoPagamento(pagamento: string): string {
    switch (pagamento) {
        case "DINHEIRO":
            return "Dinheiro";
        case "CARTAO":
            return "Cartão";
        case "PIX":
            return "PIX";
        case "CORTESIA":
            return "Cortesia";
        default:
            return "Desconhecido";
    }
}

export function tipoStatus(status: string): string {
    switch (status) {
        case "PENDENTE":
            return "Pendente";
        case "EM_PREPARO":
            return "Em preparo";
        case "EM_ENTREGA":
            return "Em entrega";
        case "ENTREGUE":
            return "Entregue";
        case "CANCELADO":
            return "Cancelado";
        default:
            return "Desconhecido";
    }
}

export function maskCpf(cpf: string): string {
    const cleanCpf = cpf.replace(/\D/g, "").replace(/\s/g, "")
    return cleanCpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
}

export function maskMoney(value: number): string {
    const formatter = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
        minimumFractionDigits: 2
    });
    return formatter.format(value);
}


export function maskDate(date: string): string {
    const data = new Date(date);
    return data.toLocaleString('pt-BR');
}

export function maskDateWithoutHour(date: string): string {
    const data = new Date(date);
    return data.toLocaleDateString('pt-BR');
}

export function maskEndereco(endereco: any): string {
    return `${endereco.rua}, ${endereco.numero}${endereco.complemento ? `, ${endereco.complemento}` : ""} - ${endereco.bairro}`;
}

export function unmaskMoney(value: string): number {
    value = value.replace("R$", "").trim();

    value = value.replace(/\./g, "");

    value = value.replace(",", ".");

    return parseFloat(value);
}

export function ummaskPhone(phone: string): string {
    return phone.replace(/\D/g, "");
}

// Função para limpar telefone removendo todos os caracteres especiais
export function cleanPhone(phone: string): string {
    if (!phone) return "";
    return phone.replace(/\D/g, "");
}
