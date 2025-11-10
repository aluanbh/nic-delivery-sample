import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Image from "next/image";

interface QrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  qrCode: string;
  instanceName: string;
}

export function QrCodeModal({ isOpen, onClose, qrCode, instanceName }: QrCodeModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Escaneie o QR Code</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center space-y-4">
          <Image
            src={qrCode}
            alt="QR Code"
            width={300}
            height={300}
            className="rounded-lg"
          />
          <p className="text-sm text-gray-500">
            Use o WhatsApp no seu celular para escanear este código QR
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
} 