import React, { useState, useEffect, useRef } from 'react';

interface Option {
    id: number;
    nome: string;
    telefone: string;
}

interface MultiSelectProps {
    options: Option[];
    selected: Option[];
    onSelect: (option: Option) => void;
    onDeselect: (option: Option) => void;
    onSelectAll: () => void;
}

const MultiSelect = ({
    options,
    selected,
    onSelect,
    onDeselect,
    onSelectAll,
}: MultiSelectProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState(''); // Estado para o termo de busca
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Verifica se todos os itens estão selecionados
    const allSelected = options.length > 0 && options.length === selected.length;

    const isSelected = (option: Option) => {
        return selected.some((item) => item.id === option.id);
    };

    const toggleDropdown = () => {
        setIsOpen((prev) => !prev);
    };

    // Fecha o dropdown ao clicar fora
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Filtra as opções com base no termo de busca
    const filteredOptions = options.filter(
        (option) =>
            option.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
            option.telefone.includes(searchTerm)
    );

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Botão para abrir/fechar o dropdown */}
            <button
                type="button"
                onClick={toggleDropdown}
                className="w-full px-4 py-2 text-left bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
                {/* Mostra quantidade de selecionados ou mensagem padrão */}
                {selected.length > 0
                    ? `${selected.length} cliente(s) selecionado(s)`
                    : "Selecione os clientes"}
            </button>

            {/* Dropdown */}
            {isOpen && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-300 rounded-md shadow-lg">
                    {/* Campo de busca fixo */}
                    <div className="px-4 py-2 border-b border-gray-200 bg-white sticky top-0">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar por nome ou telefone"
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    {/* Opções roláveis */}
                    <div className="max-h-64 overflow-y-auto">
                        {/* Selecionar/Desmarcar Todos */}
                        <div
                            onClick={onSelectAll}
                            className="px-4 py-2 cursor-pointer hover:bg-gray-100 font-medium"
                        >
                            {allSelected ? "Desmarcar Todos" : "Selecionar Todos"}
                        </div>

                        {/* Lista de opções filtradas */}
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((option) => (
                                <div
                                    key={option.id}
                                    className={`px-4 py-2 cursor-pointer hover:bg-gray-100 flex items-center ${isSelected(option) ? 'bg-blue-50' : ''
                                        }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={isSelected(option)}
                                        onChange={() => {
                                            if (isSelected(option)) {
                                                onDeselect(option);
                                            } else {
                                                onSelect(option);
                                            }
                                        }}
                                        className="mr-2"
                                        aria-label={option.nome}
                                        title={option.nome}
                                        placeholder={option.nome}
                                    />
                                    {option.nome} - {option.telefone}
                                </div>
                            ))
                        ) : (
                            <div className="px-4 py-2 text-gray-500">Nenhum resultado encontrado</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MultiSelect;
