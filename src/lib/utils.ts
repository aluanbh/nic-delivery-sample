import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPhoneToEvolution(phone: string): string {
    // Remove todos os caracteres não numéricos
    const cleanPhone = phone.replace(/\D/g, '');
    
    // Se o número já começa com 55, retorna como está
    if (cleanPhone.startsWith('55')) {
        return cleanPhone;
    }
    
    // Se o número tem 8 dígitos (sem DDD), adiciona 389
    if (cleanPhone.length === 8) {
        return `55389${cleanPhone}`;
    }
    
    // Se o número tem 9 dígitos e começa com 3, adiciona 38
    if (cleanPhone.length === 9 && cleanPhone.startsWith('3')) {
        return `5538${cleanPhone}`;
    }
    
    // Se o número tem 11 dígitos (com DDD), adiciona 55
    if (cleanPhone.length === 11) {
        return `55${cleanPhone}`;
    }
    
    // Para outros casos, adiciona 55
    return `55${cleanPhone}`;
}

export function maskPhones(phone: string): string {
    const cleanPhone = phone.replace(/\D/g, "").replace(/\s/g, "");
    if (cleanPhone.length === 11) {
        return cleanPhone.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
    } else {
        return cleanPhone.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
    }
}

export function ummaskPhone(phone: string): string {
    return phone.replace(/\D/g, "");
}
