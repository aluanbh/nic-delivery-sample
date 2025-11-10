'use client';

import { Settings, MessageCircleCode } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ConfiguracoesPage = () => {
    const pathname = usePathname();

    const menuItems = [
        {
            title: 'WhatsApp',
            icon: MessageCircleCode,
            href: '/configuracoes/whatsapp'
        }
    ];

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-6">Configurações</h1>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {menuItems.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`p-4 border rounded-lg flex items-center gap-3 hover:bg-gray-50 transition-colors ${
                            pathname === item.href ? 'bg-gray-50 border-primary' : ''
                        }`}
                    >
                        <item.icon className="w-5 h-5" />
                        <span>{item.title}</span>
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default ConfiguracoesPage;
