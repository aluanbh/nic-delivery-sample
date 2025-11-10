'use client';

import React from 'react';
import Image from 'next/image';

interface ModalQRCodeProps {
    isOpen: boolean;
    onClose: () => void;
    qrCode: string | null;
}

const ModalQRCode: React.FC<ModalQRCodeProps> = ({ isOpen, onClose, qrCode }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
                <h2 className="text-xl font-bold mb-4">Escaneie o QR Code</h2>
                {qrCode ? (
                    <Image
                        src={qrCode}
                        alt="QR Code"
                        width={300}
                        height={300}
                        className="mx-auto"
                    />
                ) : (
                    <p>Carregando QR Code...</p>
                )}
                <button
                    onClick={onClose}
                    className="mt-4 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600"
                >
                    Fechar
                </button>
            </div>
        </div>
    );
};

export default ModalQRCode;