'use client';

import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import MultiSelectBox from '@/components/multiSelectBox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

interface Cliente {
    id: number;
    nome: string;
    telefone: string;
}

const WhatsAppMessagePage = () => {
    const [loading, setLoading] = useState(true);
    const [loadingSend, setLoadingSend] = useState(false);
    const [sendProgress, setSendProgress] = useState({ current: 0, total: 0, currentClient: '' });
    const [sendResults, setSendResults] = useState<{
        total: number;
        success: number;
        failed: number;
        failedNumbers: string[];
        retriedNumbers: string[];
        retryAttempts: number;
        errorDetails: { cliente: string; error: string; attempts: number }[];
        successDetails: { cliente: string; attempts: number }[];
    } | null>(null);
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [selectedClientes, setSelectedClientes] = useState<Cliente[]>([]);
    const [message, setMessage] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [clearSearch, setClearSearch] = useState(0);

    const fetchClients = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/cliente');
            const data = await response.json();

            // Usa o ID real do banco de dados em vez de índice
            const clientsWithPhones = data.map((client: any) => ({
                id: client.id, // Usa o ID real do banco
                nome: client.nome,
                telefone: formatPhone(client.telefone.replace(/\D/g, '')),
            }));

            // Remove duplicatas por telefone (mantém o primeiro encontrado)
            const duplicatesFound: any[] = [];
            const uniqueClients = clientsWithPhones.filter((client: any, index: number, self: any[]) => {
                const firstIndex = self.findIndex((c: any) => c.telefone === client.telefone);
                if (firstIndex !== index) {
                    duplicatesFound.push(client);
                    return false;
                }
                return true;
            });

            console.log(`Total de clientes: ${data.length}, Únicos por telefone: ${uniqueClients.length}`);
            if (data.length !== uniqueClients.length) {
                const duplicatesRemoved = data.length - uniqueClients.length;
                console.warn(`Removidas ${duplicatesRemoved} duplicatas por telefone na carga inicial`);
                console.log('⚠️ ATENÇÃO: Duplicados detectados após formatação de telefone!');
                console.log('Clientes duplicados removidos:', duplicatesFound.map(d => `${d.nome} (${d.telefone}) - ID: ${d.id}`));
                console.log('💡 Isso pode indicar que diferentes números do banco resultam no mesmo número formatado');
                toast.info(`${duplicatesRemoved} números duplicados foram removidos após formatação: ${duplicatesFound.map(d => d.nome).join(', ')}`);
            }

            setClientes(uniqueClients);
        } catch (error) {
            toast.error('Erro ao buscar clientes');
        } finally {
            setLoading(false);
        }
    };

    const formatPhone = (phone: string) => {
        if (phone.length === 8) {
            return `389${phone}`;
        }
        if (phone.length === 9 && phone.startsWith('3')) {
            return `38${phone}`;
        }
        return phone;
    };



    useEffect(() => {
        fetchClients();
    }, []);

    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    const sendMessageToClient = async (cliente: Cliente, attempt: number = 1): Promise<{ success: boolean; error?: string; totalAttempts: number }> => {
        const MAX_RETRIES = 3;
        const RETRY_DELAY = 2000; // 2 segundos entre tentativas

        console.log(`📤 Tentativa ${attempt}/${MAX_RETRIES} para ${cliente.nome} (${cliente.telefone})`);

        try {
            let responseText: any;
            let responseImage: any;
            let hasError = false;
            let errorMessage = '';

            if (message.trim()) {
                responseText = await fetch('/api/evolution/text', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        text: message,
                        number: cliente.telefone,
                    }),
                });
            }

            if (image) {
                const mediatype = image.type.startsWith('image/') ? 'image' : 'video';

                const formDataImage = new FormData();
                formDataImage.append('number', cliente.telefone);
                formDataImage.append('image', image);
                formDataImage.append('mediatype', mediatype);

                if (image.size > (mediatype === 'image' ? 10 * 1024 * 1024 : 100 * 1024 * 1024)) {
                    return { success: false, error: `O ${mediatype} deve ter no máximo ${mediatype === 'image' ? '10MB' : '100MB'}`, totalAttempts: 1 };
                }
                if (mediatype !== 'image' && mediatype !== 'video') {
                    return { success: false, error: 'Apenas imagens ou vídeos são permitidos', totalAttempts: 1 };
                }

                responseImage = await fetch('/api/evolution/image', {
                    method: 'POST',
                    body: formDataImage,
                });
            }

            const dataText = responseText ? await responseText.json() : null;
            const dataImage = responseImage ? await responseImage.json() : null;

            if ((dataText && dataText.error) || (dataImage && dataImage.error)) {
                hasError = true;
                errorMessage = dataText?.error || dataImage?.error || 'Erro desconhecido';
            }

            if (hasError && attempt < MAX_RETRIES) {
                console.warn(`⚠️ Tentativa ${attempt} falhou para ${cliente.telefone}: ${errorMessage}. Tentando novamente em ${RETRY_DELAY}ms...`);
                await sleep(RETRY_DELAY);
                return await sendMessageToClient(cliente, attempt + 1);
            }

            if (hasError) {
                // console.error(`❌ Falha definitiva para ${cliente.telefone} após ${attempt} tentativas: ${errorMessage}`);
            } else {
                console.log(`✅ Sucesso para ${cliente.telefone} na tentativa ${attempt}`);
            }

            return { success: !hasError, error: hasError ? errorMessage : undefined, totalAttempts: attempt };
        } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Erro desconhecido';
            // console.error(`💥 Erro na tentativa ${attempt} para ${cliente.telefone}:`, errorMsg);
            
            if (attempt < MAX_RETRIES) {
                console.warn(`⚠️ Tentativa ${attempt} falhou para ${cliente.telefone}: ${errorMsg}. Tentando novamente em ${RETRY_DELAY}ms...`);
                await sleep(RETRY_DELAY);
                return await sendMessageToClient(cliente, attempt + 1);
            }
            
            return { success: false, error: errorMsg, totalAttempts: attempt };
        }
    };

    const handleSend = async () => {
        // if ((!message.trim() && !image) || selectedClientes.length === 0) {
        //     toast.error('Por favor, preencha a mensagem ou selecione uma imagem e selecione pelo menos um cliente');
        //     return;
        // }

        // Validação adicional: remove duplicatas por telefone dos clientes selecionados
        const uniqueSelectedClientes = selectedClientes.filter((cliente, index, self) => 
            index === self.findIndex(c => c.telefone === cliente.telefone)
        );

        if (uniqueSelectedClientes.length !== selectedClientes.length) {
            const duplicatesCount = selectedClientes.length - uniqueSelectedClientes.length;
            console.warn(`Removidas ${duplicatesCount} duplicatas dos clientes selecionados`);
            toast.warning(`Atenção: ${duplicatesCount} números duplicados foram removidos da seleção`);
        }

        setLoadingSend(true);
        setSendProgress({ current: 0, total: uniqueSelectedClientes.length, currentClient: '' });
        setSendResults(null); // Limpa resultados anteriores
        
        try {
            const results = {
                total: uniqueSelectedClientes.length,
                success: 0,
                failed: 0,
                failedNumbers: [] as string[],
                retryAttempts: 0,
                retriedNumbers: [] as string[],
                errorDetails: [] as { cliente: string, error: string, attempts: number }[],
                successDetails: [] as { cliente: string, attempts: number }[]
            };

            console.log(`🚀 Iniciando envio para ${uniqueSelectedClientes.length} clientes únicos`);

            // Processa cada cliente sequencialmente para evitar sobrecarga
            for (let i = 0; i < uniqueSelectedClientes.length; i++) {
                const cliente = uniqueSelectedClientes[i];
                
                // Atualiza o progresso
                setSendProgress({ 
                    current: i + 1, 
                    total: uniqueSelectedClientes.length, 
                    currentClient: `${cliente.nome} (${cliente.telefone})` 
                });
                
                console.log(`📋 Processando ${cliente.nome} (${cliente.telefone}) - ${i + 1}/${uniqueSelectedClientes.length}`);
                
                const result = await sendMessageToClient(cliente);
                
                // Rastreia tentativas de retry
                if (result.totalAttempts > 1) {
                    results.retryAttempts += (result.totalAttempts - 1);
                    results.retriedNumbers.push(`${cliente.nome} (${cliente.telefone})`);
                }
                
                if (result.success) {
                    results.success++;
                    results.successDetails.push({
                        cliente: `${cliente.nome} (${cliente.telefone})`,
                        attempts: result.totalAttempts
                    });
                    if (result.totalAttempts > 1) {
                        console.log(`🔄 Sucesso após ${result.totalAttempts} tentativas para ${cliente.telefone}`);
                    }
                } else {
                    results.failed++;
                    results.failedNumbers.push(`${cliente.nome} (${cliente.telefone})`);
                    results.errorDetails.push({
                        cliente: `${cliente.nome} (${cliente.telefone})`,
                        error: result.error || 'Erro desconhecido',
                        attempts: result.totalAttempts
                    });
                }

                // Pequeno delay entre envios para não sobrecarregar a API
                if (i < uniqueSelectedClientes.length - 1) {
                    await sleep(500);
                }
            }

            // Relatório final detalhado
            console.log('\n📊 ===== RELATÓRIO FINAL DE ENVIO =====');
            console.log(`📈 Total processado: ${results.total}`);
            console.log(`✅ Sucessos: ${results.success}`);
            console.log(`❌ Falhas: ${results.failed}`);
            console.log(`🔄 Total de tentativas de retry: ${results.retryAttempts}`);
            
            if (results.retriedNumbers.length > 0) {
                console.log('\n🔄 NÚMEROS QUE FORAM REENVIADOS:');
                results.retriedNumbers.forEach(numero => {
                    console.log(`   • ${numero}`);
                });
            }
            
            if (results.errorDetails.length > 0) {
                console.log('\n❌ DETALHES DOS ERROS:');
                results.errorDetails.forEach(detail => {
                    console.log(`   • ${detail.cliente} - ${detail.attempts} tentativas - Erro: ${detail.error}`);
                });
            }
            
            console.log('\n🏁 ===== FIM DO RELATÓRIO =====\n');

            const successMessage = `Mensagens processadas!
                Total: ${results.total}
                Sucesso: ${results.success}
                Falhas: ${results.failed}
                Reenvios: ${results.retryAttempts}`;

            if (results.failed > 0) {
                toast.error(`${successMessage}\nClientes com falha: ${results.failedNumbers.join(', ')}`);
            } else {
                toast.success(successMessage);
            }
            
            // Log adicional para números reenviados
            if (results.retriedNumbers.length > 0) {
                console.log(`🔄 Números que precisaram de reenvio (${results.retriedNumbers.length}): ${results.retriedNumbers.join(', ')}`);
            }

            // Salva os resultados para exibir na tela
            setSendResults({
                total: results.total,
                success: results.success,
                failed: results.failed,
                failedNumbers: results.failedNumbers,
                retriedNumbers: results.retriedNumbers,
                retryAttempts: results.retryAttempts,
                errorDetails: results.errorDetails,
                successDetails: results.successDetails
            });

            setMessage('');
            setImage(null);
            setSelectedClientes([]);
            setClearSearch(prev => prev + 1);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        } catch (error) {
            toast.error('Erro ao enviar mensagens');
        } finally {
            setLoadingSend(false);
            // Não limpa o progresso aqui para manter os resultados visíveis
            setImage(null);
            setMessage('');
            setSelectedClientes([]);
        }
    };

    if (loading) {
        return (
            <div className="p-4">
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-2xl font-bold">Enviar Mensagem em Massa</h1>
                    <Link
                        href="/whatsapp"
                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        <span>Voltar</span>
                    </Link>
                </div>
                <div className="bg-white p-6 rounded-lg shadow">
                    <div className="animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
                        <div className="space-y-4">
                            <div className="h-10 bg-gray-200 rounded"></div>
                            <div className="h-32 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">Enviar Mensagem em Massa</h1>
                <Link
                    href="/whatsapp"
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                >
                    <ArrowLeft className="w-5 h-5" />
                    <span>Voltar</span>
                </Link>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
                <div className="space-y-4">
                    <div>
                        <Label>Clientes</Label>
                        <div className="mt-1 border rounded-md h-64 overflow-y-auto">
                            <MultiSelectBox
                                options={clientes}
                                selected={selectedClientes}
                                clearSearch={clearSearch}
                                onSelect={(option) => {
                                    console.log('🔵 onSelect chamado para:', option);
                                    console.log('🔵 Estado atual selectedClientes:', selectedClientes);
                                    setSelectedClientes((prev) => {
                                        console.log('🔵 Estado anterior no setSelectedClientes:', prev);
                                        
                                        // Verifica se já está selecionado usando o ID
                                        const isAlreadySelected = prev.some(cliente => cliente.id === option.id);
                                        console.log('🔵 Já selecionado?', isAlreadySelected);
                                        
                                        if (!isAlreadySelected) {
                                            const newState = [...prev, option];
                                            console.log('🔵 Novo estado:', newState);
                                            return newState;
                                        }
                                        return prev;
                                    });
                                }}
                                onDeselect={(option) => {
                    setSelectedClientes(prev => prev.filter(cliente => cliente.id !== option.id));
                }}
                                onSelectAll={() => {
                                    const allSelected = clientes.length === selectedClientes.length;
                                    setSelectedClientes(allSelected ? [] : clientes);
                                }}
                            />
                        </div>
                    </div>

                    <div>
                        <Label>Mensagem</Label>
                        <Textarea
                            className="mt-1"
                            placeholder="Digite sua mensagem"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                        />
                    </div>

                    <div>
                        <Label>Imagem (opcional)</Label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            //aceitar imagem ou vídeo
                            accept="image/*,video/*"
                            title="Selecione uma imagem ou vídeo para enviar"
                            onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                    if (e.target.files[0].size > 10 * 1024 * 1024) {
                                        toast.error('O arquivo deve ter no máximo 10MB');
                                        return;
                                    }
                                    if (!e.target.files[0].type.startsWith('image/') && !e.target.files[0].type.startsWith('video/')) {
                                        toast.error('Apenas imagens ou vídeos são permitidos');
                                        return;
                                    }
                                    if (image) {
                                        toast.error('Você já selecionou uma imagem ou vídeo');
                                        return;
                                    }
                                    if (e.target.files[0].type.startsWith('video/') && e.target.files[0].size > 100 * 1024 * 1024) {
                                        toast.error('O vídeo deve ter no máximo 100MB');
                                        return;
                                    }
                                    if (e.target.files[0].type.startsWith('image/') && e.target.files[0].size > 10 * 1024 * 1024) {
                                        toast.error('A imagem deve ter no máximo 10MB');
                                        return;
                                    }
                                    setImage(e.target.files[0]);
                                }
                            }}
                            className="mt-1 block w-full text-sm text-gray-500
                                file:mr-4 file:py-2 file:px-4
                                file:rounded-md file:border-0
                                file:text-sm file:font-semibold
                                file:bg-blue-50 file:text-blue-700
                                hover:file:bg-blue-100"
                        />
                    </div>

                    <div className="flex justify-end">
                        <Button
                            onClick={handleSend}
                            disabled={loadingSend}
                        >
                            {loadingSend ? 'Enviando...' : 'Enviar Mensagens'}
                        </Button>
                    </div>

                    {/* Indicador de progresso e resultados */}
                    {(loadingSend && sendProgress.total > 0) || sendResults ? (
                        <div className="mt-4 p-4 rounded-lg border">
                            {loadingSend ? (
                                // Exibe progresso durante o envio
                                <div className="bg-blue-50 p-4 rounded-lg">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-sm font-medium text-blue-900">
                                            Enviando mensagens...
                                        </span>
                                        <span className="text-sm text-blue-700">
                                            {sendProgress.current} de {sendProgress.total}
                                        </span>
                                    </div>
                                    
                                    {/* Barra de progresso */}
                                    <div className="w-full bg-blue-200 rounded-full h-2 mb-2">
                                        <div 
                                            className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                                            style={{ width: `${(sendProgress.current / sendProgress.total) * 100}%` }}
                                        ></div>
                                    </div>
                                    
                                    {/* Cliente atual */}
                                    {sendProgress.currentClient && (
                                        <div className="text-xs text-blue-600">
                                            Enviando para: <span className="font-medium">{sendProgress.currentClient}</span>
                                        </div>
                                    )}
                                </div>
                            ) : sendResults ? (
                                // Exibe resultados finais
                                <div className={`p-4 rounded-lg ${
                                    sendResults.failed === 0 ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
                                }`}>
                                    <div className="flex justify-between items-center mb-3">
                                        <span className={`text-sm font-medium ${
                                            sendResults.failed === 0 ? 'text-green-900' : 'text-yellow-900'
                                        }`}>
                                            {sendResults.failed === 0 ? '✅ Envio concluído!' : '⚠️ Envio concluído com falhas'}
                                        </span>
                                        <button 
                                            onClick={() => setSendResults(null)}
                                            className="text-xs text-gray-500 hover:text-gray-700"
                                        >
                                            ✕ Fechar
                                        </button>
                                    </div>
                                    
                                    {/* Estatísticas */}
                                    <div className="grid grid-cols-2 gap-4 mb-3">
                                        <div className="text-center">
                                            <div className="text-lg font-bold text-green-600">{sendResults.success}</div>
                                            <div className="text-xs text-gray-600">Sucessos</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-lg font-bold text-red-600">{sendResults.failed}</div>
                                            <div className="text-xs text-gray-600">Falhas</div>
                                        </div>
                                    </div>
                                    
                                    {/* Reenvios */}
                                    {sendResults.retryAttempts > 0 && (
                                        <div className="mb-3 p-2 bg-blue-100 rounded text-xs">
                                            <span className="font-medium text-blue-800">🔄 Reenvios: {sendResults.retryAttempts}</span>
                                            {sendResults.retriedNumbers.length > 0 && (
                                                <div className="mt-1 text-blue-700">
                                                    Números reenviados: {sendResults.retriedNumbers.slice(0, 3).join(', ')}
                                                    {sendResults.retriedNumbers.length > 3 && ` e mais ${sendResults.retriedNumbers.length - 3}...`}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    
                                    {/* Falhas */}
                                    {sendResults.failed > 0 && (
                                        <div className="p-2 bg-red-100 rounded text-xs">
                                            <span className="font-medium text-red-800">❌ Falhas definitivas:</span>
                                            <div className="mt-1 text-red-700">
                                                {sendResults.failedNumbers.slice(0, 3).join(', ')}
                                                {sendResults.failedNumbers.length > 3 && ` e mais ${sendResults.failedNumbers.length - 3}...`}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                 ) : null}
                                                            
                                {/* Lista detalhada de resultados */}
                                {sendResults && (
                                    <div className="mt-4 space-y-3">
                                        {/* Lista de sucessos */}
                                        {sendResults.successDetails && sendResults.successDetails.length > 0 && (
                                            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                                                <h4 className="text-sm font-medium text-green-800 mb-2 flex items-center">
                                                    ✅ Envios bem-sucedidos ({sendResults.successDetails.length})
                                                </h4>
                                                <div className="max-h-32 overflow-y-auto space-y-1">
                                                    {sendResults.successDetails.map((detail, index) => (
                                                        <div key={index} className="flex justify-between items-center text-xs bg-white p-2 rounded border">
                                                            <span className="text-green-700 font-medium">{detail.cliente}</span>
                                                            <span className="text-green-600">
                                                                {detail.attempts > 1 ? `${detail.attempts} tentativas` : '1ª tentativa'}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        
                                        {/* Lista de falhas */}
                                        {sendResults.errorDetails && sendResults.errorDetails.length > 0 && (
                                            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                                <h4 className="text-sm font-medium text-red-800 mb-2 flex items-center">
                                                    ❌ Falhas no envio ({sendResults.errorDetails.length})
                                                </h4>
                                                <div className="max-h-32 overflow-y-auto space-y-1">
                                                    {sendResults.errorDetails.map((detail, index) => (
                                                        <div key={index} className="bg-white p-2 rounded border">
                                                            <div className="flex justify-between items-start text-xs">
                                                                <span className="text-red-700 font-medium">{detail.cliente}</span>
                                                                <span className="text-red-600">
                                                                    {detail.attempts} tentativa{detail.attempts > 1 ? 's' : ''}
                                                                </span>
                                                            </div>
                                                            <div className="text-xs text-red-600 mt-1 italic">
                                                                Motivo: {detail.error}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : null}
                </div>
            </div>
        </div>
    );
};

export default WhatsAppMessagePage;