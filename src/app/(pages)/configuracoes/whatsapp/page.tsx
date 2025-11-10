'use client';

import { useEffect, useState } from 'react';
import { MessageCircleCode, Trash2, Power, QrCode, Star,Dog } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { WhatsAppConnectModal } from '@/components/whatsapp/WhatsAppConnectModal';
import { maskPhones, ummaskPhone } from '@/utils/conversoes';
import { toast } from 'sonner';
import LoadingScreenInterno from '@/components/loadingInterno';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Instance {
  id: string;
  instanceName: string;
  status: string;
  number: string;
  isMain: boolean;
  inteligencia: string;
}

export default function WhatsAppConfigPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [instanceName, setInstanceName] = useState('');
    const [number, setNumber] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [instances, setInstances] = useState<Instance[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedInstance, setSelectedInstance] = useState<any | null>(null);
   
    const fetchInstances = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/evolution');
            const data = await response.json();
            console.log("data",data)
            setInstances(data);
        } catch (error) {
            console.error('Erro ao buscar conexões do WhatsApp:', error);   
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInstances();
    }, []);


    const handleDisconnect = async (instance: Instance) => {

        try {
            const response = await fetch(`/api/evolution/disconnect?instanceName=${instance.instanceName}`);
            const data = await response.json();
            
            if (response.ok) {
                toast.success('Instância desconectada com sucesso!');
                fetchInstances();
            } else {
                toast.error(data.error || 'Erro ao desconectar instância');
            }
        } catch (err) {
            console.error('Erro ao desconectar instância:', err);
            toast.error('Erro ao desconectar instância');
        }
    };

    const handleDelete = async (instance: Instance) => {
        if (!confirm('Tem certeza que deseja excluir esta instância?')) {
            return;
        }

        try {
            const response = await fetch(`/api/evolution?instanceName=${instance.instanceName}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            
            if (response.ok) {
                toast.success('Instância excluída com sucesso!');
                fetchInstances();
            } else {
                toast.error(data.error || 'Erro ao excluir instância');
            }
        } catch (err) {
            console.error('Erro ao excluir instância:', err);
            toast.error('Erro ao excluir instância');
        }
    };

    const handleShowQR = (instance: Instance) => {
        setSelectedInstance(instance);
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setError(null);
      
            const response = await fetch('/api/evolution', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    instanceName,
                    number: ummaskPhone(number),
                    integration: 'WHATSAPP-BAILEYS',
                }),
            });
            
            const data = await response.json();

            if (response.ok) {
                toast.success('Instância criada com sucesso!');
                fetchInstances();
            } else {
                const fallbackMessage = 'Erro ao salvar configurações';
                const errorMessage =
                    response.status === 409
                        ? 'Já existe uma instância com este nome'
                        : data?.error || fallbackMessage;
                setError(errorMessage);
                toast.error(errorMessage);
            }
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : 'Erro ao salvar configurações';
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setSaving(false);
            setIsModalOpen(false);
            setInstanceName('');
            setNumber('');
            setError(null);
        }
    };

    const handleStatus = async (instance: any) => {
        console.log('chamou aqui no handleStatus', instance)
        const response = await fetch(`/api/evolution/status/${instance.id}`);
        const data = await response.json();
        if (response.ok) {
            fetchInstances();
        }
        console.log('data', data);
    }

    const handleSetMain = async (instance: Instance) => {
        try {
            const response = await fetch(`/api/evolution/${instance.id}`, {
                method: 'PUT'
            });
            const data = await response.json();
            
            if (response.ok) {
                toast.success('Instância definida como principal com sucesso!');
                fetchInstances();
            } else {
                toast.error(data.error || 'Erro ao definir instância como principal');
            }
        } catch (err) {
            console.error('Erro ao definir instância como principal:', err);
            toast.error('Erro ao definir instância como principal');
        }
    };

    const handleChangeIAstatus = async (instance: any) => {
        console.log('chamou aqui no handleChangeIAstatus', instance)
        if(instance.inteligencia === 'ligada'){
            try {
               await fetch(`/api/evolution/changeia/${instance.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({
                        inteligencia: 'desligada'
                    }),
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });
            } catch (error) {
                console.error('Erro ao desligar IA:', error);
                toast.error('Erro ao desligar IA');
            } finally {
                fetchInstances();
                toast.success('IA desligada com sucesso!');
            }
        }else{
            try {
                await fetch(`/api/evolution/changeia/${instance.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({
                        inteligencia: 'ligada'
                    }),
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });
            } catch (error) {
                console.error('Erro ao ligar IA:', error);
                toast.error('Erro ao ligar IA');
            } finally {
                fetchInstances();
                toast.success('IA ligada com sucesso!');    
            }
        }
    }

    if (loading) {
        return <LoadingScreenInterno />;
    } 

  

    return (
        <div className="container mx-auto py-8 px-4">
            <div className="flex items-center gap-2 mb-8">
                <MessageCircleCode className="w-6 h-6" />
                <h1 className="text-2xl font-bold">Configurações do WhatsApp</h1>
            </div>

            <div className="grid gap-6 max-w-2xl mb-8">
                <div className="grid gap-2">
                    <Label htmlFor="instanceName">Nome da Instancia</Label>
                    <Input
                        id="instanceName"
                        value={instanceName}
                        onChange={(e) => setInstanceName(e.target.value)}
                        placeholder="Digite o nome da conexão da API"
                    />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="number">Número do WhatsApp</Label>
                    <Input
                        id="number"
                        maxLength={15}
                        minLength={14}
                        value={maskPhones(number || '')}
                        onChange={(e) => setNumber(e.target.value)}
                        placeholder="Digite somente numeros "
                    />
                </div>

                {error && (
                    <div className="text-red-500 text-sm">{error}</div>
                )}

                <div className="flex gap-4">
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? 'Salvando...' : 'Salvar Configurações'}
                    </Button>
                </div>
            </div>

            {instances.length > 0 && (
                <div className="border rounded-lg">
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Nome da Instância</TableHead>
                            <TableHead>Número</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Principal</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {instances.map((instance) => (
                            <TableRow key={instance.id}>
                                <TableCell>{instance.instanceName}</TableCell>
                                <TableCell>{instance.number ? maskPhones(instance.number) : 'sem numero'}</TableCell>
                                <TableCell>
                                    <span className={`px-2 py-1 rounded-full text-xs ${
                                        instance.status === 'open' 
                                            ? 'bg-green-100 text-green-800' 
                                            : instance.status === 'connecting'
                                            ? 'bg-yellow-100 text-yellow-800'
                                            : 'bg-red-100 text-red-800'
                                    }`}>
                                        {instance.status}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    {instance.isMain && (
                                        <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                                            Principal
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        {!instance.isMain && instance.status === 'open' && (
                                            <>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => handleSetMain(instance)}
                                            >
                                                <Star className="h-4 w-4" />
                                            </Button>
                                
                                         
                                            </>
                                        )}
                                        {instance.status === 'disconnected' || instance.status === 'close' ? (
                                           <Button
                                           variant="outline"
                                           size="icon"
                                           onClick={() => handleShowQR(instance)}
                                       >
                                           <QrCode className="h-4 w-4" />
                                       </Button>
                                        ) : (
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => handleDisconnect(instance)}
                                            >
                                                <Power className="h-4 w-4" />
                                            </Button>
                                        )}
                                        <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => handleChangeIAstatus(instance)}
                                            >
                                                <Dog className="h-4 w-4" color={instance.inteligencia === 'ligada' ? 'green' : 'red'} />
                                            </Button>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={() => handleDelete(instance)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </div>
            )}

            <WhatsAppConnectModal 
                isOpen={isModalOpen}
                instance={selectedInstance}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedInstance(null);
                    // Atualizar a lista de instâncias após fechar o modal
                    fetchInstances();
                }}
            />
        </div>
    );
}