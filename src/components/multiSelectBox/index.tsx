import React, { useState, useEffect } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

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
    clearSearch?: number;
}

const MultiSelectBox = ({
    options,
    selected,
    onSelect,
    onDeselect,
    onSelectAll,
    clearSearch,
}: MultiSelectProps) => {
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        setSearchTerm('');
    }, [clearSearch]);

    // Verifica se todos os itens estão selecionados
    const allSelected = options.length > 0 && options.length === selected.length;

    const isSelected = (option: Option) => {
        return selected.some((item) => item.id === option.id);
    };



    // Filtra as opções com base no termo de busca
    const filteredOptions = options.filter(
        (option) =>
            option.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
            option.telefone.includes(searchTerm)
    );

    return (
        <div className="w-full h-full bg-white border border-gray-300 rounded-md shadow-sm flex flex-col">
            {/* Campo de busca fixo */}
            <div className="px-4 py-2 border-b border-gray-200 bg-white">
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por nome ou telefone"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>

            {/* Opções roláveis */}
            <div className="flex-1 overflow-y-auto">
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
                            key={`${option.id}-${option.telefone}`}
                            className={`px-4 py-2 hover:bg-gray-100 flex items-center gap-2 ${isSelected(option) ? 'bg-blue-50' : ''
                                }`}
                        >
                            <Checkbox
                                id={`checkbox-${option.id}-${option.telefone}`}
                                checked={isSelected(option)}
                                onCheckedChange={(checked) => {
                                    if (checked) {
                                        onSelect(option);
                                    } else {
                                        onDeselect(option);
                                    }
                                }}
                            />

                            <Label 
                                htmlFor={`checkbox-${option.id}-${option.telefone}`}
                                className="cursor-pointer flex-1 text-sm"
                            >
                                {option.nome} - {option.telefone}
                            </Label>
                        </div>
                    ))
                ) : (
                    <div className="px-4 py-2 text-gray-500">Nenhum resultado encontrado</div>
                )}
            </div>
        </div>
    );
};

export default MultiSelectBox;
