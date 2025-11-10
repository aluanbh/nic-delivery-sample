import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import Image from 'next/image';

interface ModalQRCodeProps {
    isOpen: boolean;
    onClose: () => void;
    qrCode: string | null;
}

export function ModalQRCode({ isOpen, onClose, qrCode }: ModalQRCodeProps) {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Conectar WhatsApp</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col items-center justify-center p-4">
                    {qrCode ? (
                        <div className="relative w-64 h-64">
                            <Image
                                src={qrCode}
                                alt="QR Code do WhatsApp"
                                fill
                                className="object-contain"
                            />
                        </div>
                    ) : (
                        <div className="text-center">
                            <p>Gerando QR Code...</p>
                        </div>
                    )}
                    <p className="mt-4 text-sm text-gray-600 text-center">
                        Escaneie o QR Code com o seu WhatsApp para conectar
                    </p>
                </div>
            </DialogContent>
        </Dialog>
    );
} 