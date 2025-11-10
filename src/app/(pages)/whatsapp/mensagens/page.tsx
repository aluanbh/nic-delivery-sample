'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Search, MessageSquare, User, Phone, Send, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';

interface Mensagem {
    id: string;
    conteudo: string;
    tipo: 'ENVIADA' | 'RECEBIDA';
    createdAt: string;
    conversaId: string;
    metadata?: {
        messageId: string;
        timestamp: number;
        status: string;
        messageType: string;
        mediaUrl?: string;
        mediaType?: string;
    };
    conversa: {
        id: string;
        telefone: string;
        pushName: string | null;
        usuario: {
            nome: string;
            telefone: string;
        } | null;
    };
}

interface Conversa {
    id: string;
    telefone: string;
    pushName: string | null;
    usuario: {
        nome: string;
        telefone: string;
    } | null;
    mensagens: Mensagem[];
    ultimaMensagem: string;
    ultimaData: string;
}

export default function MensagensPage() {
    const [conversas, setConversas] = useState<Conversa[]>([]);
    const [conversaSelecionada, setConversaSelecionada] = useState<Conversa | null>(null);
    const [mensagens, setMensagens] = useState<Mensagem[]>([]);
    const [novaMensagem, setNovaMensagem] = useState('');
    const [imagemSelecionada, setImagemSelecionada] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const carregandoRef = useRef(false);
    const [ultimaAtualizacao, setUltimaAtualizacao] = useState<string>('');
    const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const carregamentoInicialRef = useRef(false);

    const carregarConversas = async () => {
        if (carregandoRef.current) {
            console.log('🔄 Já está carregando conversas...');
            return;
        }

        try {
            console.log('🔄 Iniciando carregamento de conversas...', { 
                isLoading, 
                carregandoRef: carregandoRef.current,
                carregamentoInicial: carregamentoInicialRef.current
            });

            carregandoRef.current = true;
            setIsLoading(true);

            const params = new URLSearchParams();
            if (conversaSelecionada) params.append('telefone', conversaSelecionada.telefone);

            console.log('🔄 Buscando conversas...', { url: `/api/mensagem?${params.toString()}` });
            const response = await fetch(`/api/mensagem?${params.toString()}`);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error('❌ Erro na resposta da API:', {
                    status: response.status,
                    statusText: response.statusText,
                    error: errorData
                });
                throw new Error(`Erro ao carregar conversas (${response.status})`);
            }

            const data = await response.json();
            console.log('📥 Dados recebidos:', { 
                totalConversas: Array.isArray(data) ? data.length : 0,
                timestamp: new Date().toISOString()
            });
            
            // Garantir que data é um array e filtrar conversas inválidas
            const conversasData: Conversa[] = Array.isArray(data) 
                ? data.filter((conversa: any) => {
                    const isValid = conversa && 
                        conversa.id && 
                        conversa.telefone && 
                        typeof conversa.telefone === 'string' &&
                        conversa.telefone.length > 0;
                    
                    if (!isValid) {
                        console.warn('⚠️ Conversa inválida encontrada:', conversa);
                    }
                    return isValid;
                })
                : [];

            if (conversasData.length === 0) {
                console.log('⚠️ Nenhuma conversa válida encontrada');
            }

            // Ordenar conversas por data da última mensagem
            conversasData.sort((a, b) => {
                const dataA = a.ultimaData ? new Date(a.ultimaData).getTime() : 0;
                const dataB = b.ultimaData ? new Date(b.ultimaData).getTime() : 0;
                return dataB - dataA;
            });

            console.log('✅ Atualizando estado com conversas:', {
                total: conversasData.length,
                primeiraConversa: conversasData[0] ? {
                    id: conversasData[0].id,
                    telefone: conversasData[0].telefone,
                    ultimaMensagem: conversasData[0].ultimaMensagem
                } : null
            });

            setConversas(conversasData);
            setUltimaAtualizacao(new Date().toISOString());

            // Se houver uma conversa selecionada, atualizar suas mensagens
            if (conversaSelecionada) {
                const conversaAtualizada = conversasData.find(c => c.telefone === conversaSelecionada.telefone);
                if (conversaAtualizada) {
                    console.log('✅ Atualizando conversa selecionada:', {
                        id: conversaAtualizada.id,
                        telefone: conversaAtualizada.telefone,
                        totalMensagens: conversaAtualizada.mensagens?.length || 0
                    });
                    setMensagens(conversaAtualizada.mensagens || []);
                    setConversaSelecionada(prev => prev ? {
                        ...prev,
                        mensagens: conversaAtualizada.mensagens || []
                    } : null);
                }
            }
        } catch (error) {
            console.error('❌ Erro ao carregar conversas:', error);
            if (!conversaSelecionada) {
                setConversas([]);
            }
            alert(error instanceof Error ? error.message : 'Erro ao carregar conversas');
        } finally {
            console.log('✅ Finalizando carregamento de conversas...', { 
                isLoading, 
                carregandoRef: carregandoRef.current,
                carregamentoInicial: carregamentoInicialRef.current
            });
            setIsLoading(false);
            carregandoRef.current = false;
            carregamentoInicialRef.current = true;
        }
    };

    // Função para atualizar o timestamp
    const atualizarTimestamp = useCallback(() => {
        setUltimaAtualizacao(new Date().toISOString());
    }, []);

    // Função para buscar atualizações
    const buscarAtualizacoes = async () => {
        if (carregandoRef.current) {
            console.log('Já está carregando atualizações...');
            return;
        }

        try {
            carregandoRef.current = true;
            const params = new URLSearchParams();
            params.append('ultimaAtualizacao', ultimaAtualizacao || new Date(0).toISOString());
            if (conversaSelecionada) {
                params.append('telefone', conversaSelecionada.telefone);
            }

            console.log('🔄 Buscando atualizações...', { 
                ultimaAtualizacao: ultimaAtualizacao || new Date(0).toISOString(),
                conversaSelecionada: conversaSelecionada?.telefone
            });

            const response = await fetch(`/api/mensagem/atualizacoes?${params.toString()}`);
            
            if (!response.ok) {
                throw new Error(`Erro ao buscar atualizações (${response.status})`);
            }

            const data = await response.json();
            console.log('📥 Dados brutos recebidos:', data);

            // Atualizar conversas se houver mudanças
            if (data.conversas?.length > 0) {
                console.log('📥 Processando conversas atualizadas:', {
                    total: data.conversas.length,
                    conversas: data.conversas.map((c: any) => ({
                        id: c.id,
                        telefone: c.telefone,
                        totalMensagens: c.mensagens?.length || 0,
                        ultimaMensagem: c.ultimaMensagem
                    }))
                });

                setConversas(prevConversas => {
                    const conversasAtualizadas = [...prevConversas];
                    
                    data.conversas.forEach((conversaAtualizada: Conversa) => {
                        const index = conversasAtualizadas.findIndex(c => c.id === conversaAtualizada.id);
                        if (index >= 0) {
                            // Manter as mensagens existentes e adicionar apenas as novas
                            const mensagensExistentes = conversasAtualizadas[index].mensagens || [];
                            const mensagensNovas = conversaAtualizada.mensagens || [];
                            
                            // Filtrar apenas mensagens que não existem na lista atual
                            const mensagensUnicas = mensagensNovas.filter((nova: Mensagem) => 
                                !mensagensExistentes.some(existente => existente.id === nova.id)
                            );

                            conversasAtualizadas[index] = {
                                ...conversasAtualizadas[index],
                                ...conversaAtualizada,
                                mensagens: [...mensagensExistentes, ...mensagensUnicas]
                                    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                            };
                        } else {
                            conversasAtualizadas.push(conversaAtualizada);
                        }
                    });

                    // Ordenar por data da última mensagem
                    return conversasAtualizadas.sort((a, b) => {
                        const dataA = a.ultimaData ? new Date(a.ultimaData).getTime() : 0;
                        const dataB = b.ultimaData ? new Date(b.ultimaData).getTime() : 0;
                        return dataB - dataA;
                    });
                });

                // Se houver uma conversa selecionada, atualizar suas mensagens
                if (conversaSelecionada) {
                    const conversaAtualizada = data.conversas.find((c: Conversa) => c.id === conversaSelecionada.id);
                    if (conversaAtualizada) {
                        // Manter as mensagens existentes e adicionar apenas as novas
                        const mensagensExistentes = mensagens;
                        const mensagensNovas = conversaAtualizada.mensagens || [];
                        
                        // Filtrar apenas mensagens que não existem na lista atual
                        const mensagensUnicas = mensagensNovas.filter((nova: Mensagem) => 
                            !mensagensExistentes.some(existente => existente.id === nova.id)
                        );

                        if (mensagensUnicas.length > 0) {
                            console.log('📥 Novas mensagens para conversa selecionada:', {
                                conversaId: conversaSelecionada.id,
                                totalNovas: mensagensUnicas.length
                            });

                            const todasMensagens = [...mensagensExistentes, ...mensagensUnicas]
                                .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

                            setMensagens(todasMensagens);
                            setConversaSelecionada(prev => {
                                if (!prev) return null;
                                return {
                                    ...prev,
                                    mensagens: todasMensagens,
                                    ultimaMensagem: conversaAtualizada.ultimaMensagem,
                                    ultimaData: conversaAtualizada.ultimaData
                                };
                            });

                            // Scroll para a última mensagem apenas se houver novas mensagens
                            setTimeout(() => {
                                const container = document.getElementById('mensagens-container');
                                if (container) {
                                    container.scrollTop = container.scrollHeight;
                                }
                            }, 100);
                        }
                    }
                }
            }

            // Atualizar timestamp da última atualização
            atualizarTimestamp();
        } catch (error) {
            console.error('❌ Erro ao buscar atualizações:', error);
        } finally {
            carregandoRef.current = false;
        }
    };

    // Efeito para carregar conversas inicialmente
    useEffect(() => {
        if (!carregamentoInicialRef.current) {
            console.log('🔄 Iniciando carregamento inicial de conversas...');
            carregarConversas();
        }
    }, []);

    // Efeito para iniciar o polling após o carregamento inicial
    useEffect(() => {
        if (carregamentoInicialRef.current) {
            console.log('🔄 Iniciando polling de atualizações (intervalo: 10s)...');
            
            // Inicializar o timestamp
            atualizarTimestamp();
            
            // Buscar atualizações imediatamente
            buscarAtualizacoes();

            // Configurar intervalo de polling (a cada 10 segundos)
            pollingIntervalRef.current = setInterval(buscarAtualizacoes, 10000);

            return () => {
                console.log('🛑 Parando polling de atualizações...');
                if (pollingIntervalRef.current) {
                    clearInterval(pollingIntervalRef.current);
                }
            };
        }
    }, [carregamentoInicialRef.current, conversaSelecionada?.id, atualizarTimestamp]);

    const formatarData = (data: string) => {
        try {
            const dataObj = new Date(data);
            if (isNaN(dataObj.getTime())) {
                return 'Data inválida';
            }
            return format(dataObj, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR });
        } catch (error) {
            console.error('Erro ao formatar data:', error);
            return 'Data inválida';
        }
    };

    const formatarDataSimples = (data: string) => {
        try {
            const dataObj = new Date(data);
            if (isNaN(dataObj.getTime())) {
                return 'Data inválida';
            }
            return format(dataObj, "dd/MM/yyyy", { locale: ptBR });
        } catch (error) {
            console.error('Erro ao formatar data:', error);
            return 'Data inválida';
        }
    };

    const scrollParaUltimaMensagem = useCallback(() => {
        // Aguardar o próximo ciclo de renderização para garantir que o DOM foi atualizado
        setTimeout(() => {
            const scrollContainer = document.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollContainer) {
                // Rolar para o final do container
                scrollContainer.scrollTo({
                    top: scrollContainer.scrollHeight,
                    behavior: 'smooth'
                });
            }
        }, 100);
    }, []);

    // Efeito para rolar para a última mensagem quando abrir o modal
    useEffect(() => {
        if (conversaSelecionada) {
            scrollParaUltimaMensagem();
        }
    }, [conversaSelecionada, scrollParaUltimaMensagem]);

    // Efeito para rolar para a última mensagem quando as mensagens mudarem
    useEffect(() => {
        if (mensagens.length > 0) {
            scrollParaUltimaMensagem();
        }
    }, [mensagens, scrollParaUltimaMensagem]);

    const abrirConversa = (conversa: Conversa) => {
        // Ordenar mensagens por data (mais recentes por último)
        const mensagensOrdenadas = [...conversa.mensagens].sort((a, b) => 
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        
        setConversaSelecionada({
            ...conversa,
            mensagens: mensagensOrdenadas
        });
        setMensagens(mensagensOrdenadas);
    };

    const enviarMensagem = async () => {
        if (!conversaSelecionada || !novaMensagem.trim()) {
            console.log('⚠️ Tentativa de envio inválida:', { 
                temConversa: !!conversaSelecionada, 
                mensagemVazia: !novaMensagem.trim() 
            });
            return;
        }

        try {
            console.log('📤 Iniciando envio de mensagem:', {
                telefone: conversaSelecionada.telefone,
                tamanhoMensagem: novaMensagem.length
            });

            setIsSending(true);
            const response = await fetch('/api/whatsapp/enviar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    telefone: conversaSelecionada.telefone,
                    mensagem: novaMensagem.trim()
                })
            });

            const responseData = await response.json().catch(() => null);
            
            if (!response.ok) {
                console.error('❌ Erro na resposta do servidor:', {
                    status: response.status,
                    statusText: response.statusText,
                    data: responseData
                });
                throw new Error(responseData?.error || 'Erro ao enviar mensagem');
            }

            console.log('✅ Mensagem enviada com sucesso:', responseData);
            
            if (responseData.mensagem) {
                const novaMensagemObj = {
                    ...responseData.mensagem,
                    conversa: conversaSelecionada
                };

                // Atualizar a lista de mensagens da conversa atual
                const mensagensAtualizadas = [...mensagens, novaMensagemObj];
                setMensagens(mensagensAtualizadas);

                // Atualizar a conversa selecionada
                const conversaAtualizada = {
                    ...conversaSelecionada,
                    mensagens: mensagensAtualizadas,
                    ultimaMensagem: novaMensagemObj.conteudo,
                    ultimaData: novaMensagemObj.createdAt
                };
                setConversaSelecionada(conversaAtualizada);

                // Atualizar a lista de conversas
                setConversas(prev => {
                    const conversasAtualizadas = prev.map(c => 
                        c.id === conversaSelecionada.id ? conversaAtualizada : c
                    );

                    // Ordenar conversas por data da última mensagem (mais recentes primeiro)
                    return conversasAtualizadas.sort((a, b) => {
                        const dataA = a.ultimaData ? new Date(a.ultimaData).getTime() : 0;
                        const dataB = b.ultimaData ? new Date(b.ultimaData).getTime() : 0;
                        return dataB - dataA;
                    });
                });
            }

            setNovaMensagem('');
            scrollParaUltimaMensagem();
        } catch (error) {
            console.error('❌ Erro ao enviar mensagem:', error);
            alert(error instanceof Error ? error.message : 'Erro ao enviar mensagem. Tente novamente.');
        } finally {
            setIsSending(false);
        }
    };

    const enviarImagem = async (file: File) => {
        if (!conversaSelecionada) {
            console.log('⚠️ Tentativa de envio inválida: sem conversa selecionada');
            return;
        }

        try {
            console.log('📤 Iniciando envio de imagem:', {
                telefone: conversaSelecionada.telefone,
                nomeArquivo: file.name,
                tipo: file.type,
                tamanho: file.size
            });

            setIsSending(true);
            const formData = new FormData();
            formData.append('number', conversaSelecionada.telefone);
            formData.append('image', file);

            const response = await fetch('/api/evolution/image', {
                method: 'POST',
                body: formData
            });

            const responseData = await response.json().catch(() => null);
            
            if (!response.ok) {
                console.error('❌ Erro na resposta do servidor:', {
                    status: response.status,
                    statusText: response.statusText,
                    data: responseData
                });
                throw new Error(responseData?.error || 'Erro ao enviar imagem');
            }

            console.log('✅ Imagem enviada com sucesso:', responseData);

            // Atualizar a conversa com a nova mensagem
            const novaMensagemObj = {
                id: responseData.key?.id || Date.now().toString(),
                conteudo: 'Imagem',
                tipo: 'ENVIADA' as const,
                createdAt: new Date().toISOString(),
                conversaId: conversaSelecionada.id,
                metadata: {
                    messageId: responseData.key?.id || Date.now().toString(),
                    timestamp: Date.now(),
                    status: 'sent',
                    messageType: 'imageMessage',
                    mediaUrl: responseData.url || null
                },
                conversa: conversaSelecionada
            };

            // Atualizar a lista de mensagens
            setMensagens(prev => [...prev, novaMensagemObj]);

            // Atualizar a conversa selecionada
            setConversaSelecionada(prev => {
                if (!prev) return null;
                return {
                    ...prev,
                    mensagens: [...prev.mensagens, novaMensagemObj],
                    ultimaMensagem: 'Imagem',
                    ultimaData: novaMensagemObj.createdAt
                };
            });

            // Atualizar a lista de conversas
            setConversas(prev => {
                const conversasAtualizadas = prev.map(c => 
                    c.id === conversaSelecionada.id 
                        ? {
                            ...c,
                            ultimaMensagem: 'Imagem',
                            ultimaData: novaMensagemObj.createdAt
                        }
                        : c
                );

                // Ordenar conversas por data da última mensagem
                return conversasAtualizadas.sort((a, b) => {
                    const dataA = a.ultimaData ? new Date(a.ultimaData).getTime() : 0;
                    const dataB = b.ultimaData ? new Date(b.ultimaData).getTime() : 0;
                    return dataB - dataA;
                });
            });

            setImagemSelecionada(null);
            scrollParaUltimaMensagem();
        } catch (error) {
            console.error('❌ Erro ao enviar imagem:', error);
            alert(error instanceof Error ? error.message : 'Erro ao enviar imagem. Tente novamente.');
        } finally {
            setIsSending(false);
        }
    };

    const fecharModal = () => {
        // Não limpar as conversas ao fechar o modal
        setConversaSelecionada(null);
        setMensagens([]);
        setNovaMensagem('');
    };

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Mensagens do WhatsApp</h1>
                <div className="text-sm text-gray-500">
                    Última atualização: {ultimaAtualizacao ? format(new Date(ultimaAtualizacao), "HH:mm:ss", { locale: ptBR }) : '--:--:--'}
                </div>
            </div>

            {/* Filtro de Telefone */}
            <div className="p-4 bg-white rounded-lg shadow">
                <div className="space-y-2">
                    <label className="text-sm font-medium">Buscar por Telefone</label>
                    <div className="relative">
                        <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
                        <Input
                            placeholder="Digite o número de telefone"
                            value={conversaSelecionada?.telefone || ''}
                            onChange={(e) => {
                                if (conversaSelecionada) {
                                    setConversaSelecionada({
                                        ...conversaSelecionada,
                                        telefone: e.target.value
                                    });
                                }
                            }}
                            className="pl-9"
                        />
                    </div>
                </div>
            </div>

            {/* Lista de Conversas */}
            <div className="space-y-4">
                {isLoading && !carregamentoInicialRef.current ? (
                    <div className="text-center py-8">
                        <div className="animate-pulse">Carregando conversas...</div>
                        <div className="text-sm text-gray-500 mt-2">Isso pode levar alguns segundos</div>
                    </div>
                ) : conversas.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        <div>Nenhuma conversa encontrada</div>
                        <div className="text-sm mt-2">As conversas aparecerão aqui quando houver mensagens</div>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {conversas.map((conversa) => (
                            <Card
                                key={`conversa-${conversa.id}-${conversa.telefone}`}
                                className={`cursor-pointer transition-colors hover:bg-gray-50 ${
                                    conversaSelecionada?.id === conversa.id ? 'bg-gray-50' : ''
                                }`}
                                onClick={() => abrirConversa(conversa)}
                            >
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-lg">
                                        {conversa.usuario?.nome || conversa.pushName || `Cliente (${conversa.telefone})`}
                                    </CardTitle>
                                    <CardDescription className="flex items-center gap-2">
                                        <Phone className="h-4 w-4" />
                                        {conversa.telefone}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-gray-600 truncate">
                                        {conversa.ultimaMensagem || 'Nenhuma mensagem'}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        {conversa.ultimaData ? formatarData(conversa.ultimaData) : ''}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal de Chat */}
            <Dialog open={!!conversaSelecionada} onOpenChange={fecharModal}>
                <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 gap-0">
                    {conversaSelecionada && (
                        <>
                            <DialogHeader className="p-4 border-b shrink-0">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <DialogTitle className="text-lg">
                                            {conversaSelecionada.usuario?.nome || conversaSelecionada.pushName || 'Cliente'}
                                        </DialogTitle>
                                        <p className="text-sm text-gray-500 flex items-center gap-2">
                                            <Phone className="h-4 w-4" />
                                            {conversaSelecionada.telefone}
                                        </p>
                                    </div>
                                </div>
                            </DialogHeader>
                            <div className="flex-1 flex flex-col min-h-0">
                                <ScrollArea className="flex-1">
                                    <div className="p-4 space-y-6" id="mensagens-container">
                                        {mensagens && mensagens.length > 0 ? (
                                            mensagens.map((mensagem, index) => {
                                                const dataAtual = formatarDataSimples(mensagem.createdAt);
                                                const dataAnterior = index > 0 
                                                    ? formatarDataSimples(mensagens[index - 1].createdAt)
                                                    : null;
                                                const mostrarData = dataAnterior !== dataAtual;
                                                const mensagemKey = `msg-${mensagem.id}-${mensagem.createdAt}-${index}-${mensagem.tipo}`;
                                                const isMedia = mensagem.metadata?.messageType === 'imageMessage';

                                                return (
                                                    <div key={mensagemKey}>
                                                        {mostrarData && (
                                                            <div className="flex justify-center my-4">
                                                                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                                                    {dataAtual}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <div className={`flex ${mensagem.tipo === 'ENVIADA' ? 'justify-end' : 'justify-start'}`}>
                                                            <div
                                                                className={`max-w-[70%] rounded-lg p-3 ${
                                                                    mensagem.tipo === 'ENVIADA'
                                                                        ? 'bg-blue-500 text-white'
                                                                        : 'bg-gray-100 text-gray-900'
                                                                }`}
                                                            >
                                                                {isMedia ? (
                                                                    <div className="space-y-2">
                                                                        {mensagem.metadata?.mediaUrl ? (
                                                                            <img 
                                                                                src={mensagem.metadata.mediaUrl} 
                                                                                alt="Imagem da mensagem"
                                                                                className="max-w-full rounded-lg"
                                                                                loading="lazy"
                                                                            />
                                                                        ) : (
                                                                            <div className="text-sm italic">
                                                                                {mensagem.conteudo === 'Mídia' ? 'Imagem' : mensagem.conteudo}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <p className="whitespace-pre-wrap break-words">{mensagem.conteudo}</p>
                                                                )}
                                                                <p className={`text-xs mt-1 ${
                                                                    mensagem.tipo === 'ENVIADA' ? 'text-blue-100' : 'text-gray-500'
                                                                }`}>
                                                                    {format(new Date(mensagem.createdAt), 'HH:mm', { locale: ptBR })}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="text-center text-gray-500 py-8">
                                                Nenhuma mensagem nesta conversa
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                            </div>
                            <div className="p-4 border-t shrink-0">
                                <div className="flex gap-2">
                                    <div className="flex-1 flex gap-2">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    setImagemSelecionada(file);
                                                    enviarImagem(file);
                                                }
                                            }}
                                            className="hidden"
                                            id="image-upload"
                                            title="Selecionar imagem para enviar"
                                            aria-label="Selecionar imagem para enviar"
                                        />
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={() => document.getElementById('image-upload')?.click()}
                                            type="button"
                                            title="Enviar imagem"
                                            aria-label="Enviar imagem"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                                <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
                                                <circle cx="9" cy="9" r="2"/>
                                                <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
                                            </svg>
                                        </Button>
                                        <Textarea
                                            placeholder="Digite sua mensagem..."
                                            value={novaMensagem}
                                            onChange={(e) => setNovaMensagem(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    enviarMensagem();
                                                }
                                            }}
                                            className="flex-1"
                                            rows={2}
                                        />
                                    </div>
                                    <Button
                                        onClick={enviarMensagem}
                                        disabled={isSending || !novaMensagem.trim()}
                                        className="self-end"
                                    >
                                        <Send className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
} 