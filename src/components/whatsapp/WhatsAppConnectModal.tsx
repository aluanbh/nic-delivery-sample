import { useEffect, useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface WhatsAppConnectModalProps {
    isOpen: boolean;
    onClose: () => void;
    instance: any;
}

export function WhatsAppConnectModal({ isOpen, onClose, instance }: WhatsAppConnectModalProps) {
    const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState<string>('');
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const qrTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const handleDisconnect = async () => {
        try {
            const response = await fetch(`/api/evolution/disconnect?instanceName=${instance.instanceName}`);
            const data = await response.json();
            
            if (response.ok) {
                toast.success('Conexão cancelada com sucesso!');
            } else {
                console.error('Erro ao desconectar instância:', data.error);
            }
        } catch (error) {
            console.error('Erro ao desconectar instância:', error);
        }
    };

    const handleCancel = async () => {
        // Limpar intervalos
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }
        if (qrTimeoutRef.current) {
            clearTimeout(qrTimeoutRef.current);
        }
        
        // Desconectar a instância se estiver em processo de conexão
        if (instance && connectionStatus !== 'open') {
            await handleDisconnect();
        }
        
        // Fechar o modal
        onClose();
    };

    const getQrCode = async () => {
        try { 
            const response = await fetch(`/api/evolution/${instance.id}`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                }
            );
            const data = await response.json();

            if (data.base64) {
                setQrCodeBase64(data.base64);
                // QR Code expira em 30 segundos, então vamos gerar um novo após 25 segundos
                qrTimeoutRef.current = setTimeout(() => {
                    if (connectionStatus !== 'open') {
                        getQrCode();
                    }
                }, 25000);
            }
          
        } catch (error) {
            console.log('error',error)
        }
    };

    const checkConnectionStatus = async () => {
        try {
            const response = await fetch(`/api/evolution/status/${instance.id}`);
            const data = await response.json();
            
            if (data.instance?.state) {
                setConnectionStatus(data.instance.state);
                
                if (data.instance.state === 'open') {
                    setIsConnecting(false);
                    toast.success('WhatsApp conectado com sucesso!');
                    // Limpar intervalos
                    if (intervalRef.current) {
                        clearInterval(intervalRef.current);
                    }
                    if (qrTimeoutRef.current) {
                        clearTimeout(qrTimeoutRef.current);
                    }
                    // Fechar modal após conexão bem-sucedida
                    setTimeout(() => {
                        onClose();
                    }, 1000);
                }
            }
        } catch (error) {
            console.error('Erro ao verificar status:', error);
        }
    };

    useEffect(() => {
        if (instance?.id && isOpen) {
            setQrCodeBase64(null);
            setIsConnecting(true);
            setConnectionStatus('');
            getQrCode();
            
            // Verificar status a cada 3 segundos
            intervalRef.current = setInterval(checkConnectionStatus, 3000);
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
            if (qrTimeoutRef.current) {
                clearTimeout(qrTimeoutRef.current);
            }
        };
    }, [instance, isOpen]);

    return (
        <Dialog open={isOpen} onOpenChange={handleCancel}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Conexão WhatsApp</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col items-center gap-4 py-4">
                    {connectionStatus === 'open' ? (
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <p className="text-lg font-semibold text-green-600">
                                Conectado com sucesso!
                            </p>
                            <p className="text-sm text-gray-500 text-center">
                                Seu WhatsApp foi conectado e está pronto para uso.
                            </p>
                        </div>
                    ) : qrCodeBase64 ? (
                        <div className="flex flex-col items-center gap-4">
                            <p className="text-sm text-gray-500">
                                Escaneie o QR code com seu WhatsApp
                            </p>
                            <div className="relative">
                                <img 
                                    src={qrCodeBase64} 
                                    alt="QR Code WhatsApp" 
                                    className="w-64 h-64"
                                />
                                {isConnecting && (
                                    <div className="absolute inset-0 bg-black bg-opacity-20 flex items-center justify-center">
                                        <div className="bg-white px-3 py-1 rounded-full text-sm">
                                            Aguardando conexão...
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="text-center">
                                <p className="text-xs text-gray-400">
                                    Status: {connectionStatus || 'Conectando...'}
                                </p>
                                <p className="text-xs text-gray-400 mt-1">
                                    O QR Code é renovado automaticamente a cada 30 segundos
                                </p>
                            </div>
                            <Button variant="outline" onClick={handleCancel}>
                                Cancelar
                            </Button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-4">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                            <p className="text-sm text-gray-500">
                                Gerando QR Code...
                            </p>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}