'use client';
import { MessageCircleCode, Send, Settings } from 'lucide-react';
import Link from 'next/link';

const WhatsAppPage = () => {
    const menuItems = [
        {
            title: 'Enviar Mensagem em Massa',
            description: 'Envie mensagens para múltiplos números de WhatsApp',
            icon: Send,
            href: '/whatsapp/envio-massivo',
            color: 'bg-blue-500'
        },
        {
            title: 'Configurações',
            description: 'Configure suas credenciais do WhatsApp',
            icon: Settings,
            href: '/configuracoes/whatsapp',
            color: 'bg-gray-500'
        },
        {
            title: 'Chat',
            description: 'Veja as conversas',
            icon: MessageCircleCode,
            href: '/whatsapp/mensagens',
            color: 'bg-green-500'
        }
    ];

    return (
        <div className="p-4">
            <div className="flex items-center gap-3 mb-6">
                <MessageCircleCode className="w-6 h-6" />
                <h1 className="text-2xl font-bold">WhatsApp</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {menuItems.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
                    >
                        <div className="flex items-start gap-4">
                            <div className={`p-3 rounded-lg ${item.color} text-white`}>
                                <item.icon className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold">{item.title}</h2>
                                <p className="text-gray-600 mt-1">{item.description}</p>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default WhatsAppPage;
