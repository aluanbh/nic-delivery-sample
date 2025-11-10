import { ScrollArea } from "@/components/ui/scroll-area";
import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Plus, Download, Printer } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { maskMoney } from "@/utils/conversoes";
import { jsPDF } from "jspdf";

interface TableCustomProps {
  descriptionText?: string;
  columns: string[];
  rows: any[];
  actions?: {
    label: string;
    onClick: (row: any, index: number) => void;
  }[];
  expandedRows: Set<number>;
  addNewRecord?: () => void;
  exportData?: boolean;
  printerPedidos?: boolean;
  enableSelection?: boolean;
  selectionMode?: boolean;
  selectedRows?: Set<number>;
  onSelectionChange?: (selectedRows: Set<number>) => void;
}

export default function TableCustom({
  descriptionText,
  columns,
  rows,
  actions = [],
  expandedRows,
  addNewRecord,
  exportData,
  printerPedidos,
  enableSelection = false,
  selectionMode = false,
  selectedRows = new Set(),
  onSelectionChange,
}: TableCustomProps) {
  const [search, setSearch] = React.useState("");
  const [sortConfig, setSortConfig] = React.useState<{ key: string; direction: 'asc' | 'desc' }>({ key: '', direction: 'asc' });

  const handleRowSelection = (rowIndex: number) => {
    if (!onSelectionChange) return;
    
    const newSelectedRows = new Set(selectedRows);
    if (newSelectedRows.has(rowIndex)) {
      newSelectedRows.delete(rowIndex);
    } else {
      newSelectedRows.add(rowIndex);
    }
    onSelectionChange(newSelectedRows);
  };

  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    
    if (selectedRows.size === sortedRows.length) {
      onSelectionChange(new Set());
    } else {
      const allRowIndices = new Set(sortedRows.map((_, index) => index));
      onSelectionChange(allRowIndices);
    }
  };

  const getSelectedRowsData = () => {
    return sortedRows.filter((_, index) => selectedRows.has(index));
  };

  const filteredRows = rows.filter((row) =>
    columns.some((column) =>
      String(row[column]).toLowerCase().includes(search.toLowerCase())
    )
  );

  const sortRows = (rows: any[], column: string) => {
    const direction = sortConfig.direction === 'asc' ? 1 : -1;
    return rows.sort((a, b) => {
      if (a[column] < b[column]) {
        return -1 * direction;
      }
      if (a[column] > b[column]) {
        return 1 * direction;
      }
      return 0;
    });
  };

  const requestSort = (column: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === column && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key: column, direction });
  };

  let sortedRows = sortRows(filteredRows, sortConfig.key);

  const exportDataToCSV = () => {
    const dataToExport = selectionMode && selectedRows.size > 0 ? getSelectedRowsData() : sortedRows;
    
    if (selectionMode && selectedRows.size === 0) {
      alert("Selecione pelo menos uma linha para exportar.");
      return;
    }
    
    const csvContent = "data:text/csv;charset=utf-8," + 
      columns.join(",") + "\n" +
      dataToExport.map(row => 
        columns.map(column => {
          const value = row[column];
          return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
        }).join(",")
      ).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "pedidos.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Desativar modo de seleção após exportar
    if (selectionMode && onSelectionChange) {
      onSelectionChange(new Set());
    }
  };

  const printData = () => {
    const isMobile = () => /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent);

    const dataToPrint = selectionMode && selectedRows.size > 0 ? getSelectedRowsData() : filteredRows;
    
    if (selectionMode && selectedRows.size === 0) {
      alert("Selecione pelo menos uma linha para imprimir.");
      return;
    }

    const printableContent = dataToPrint.map(row => `
      <div style="font-size: 14px; width: 58mm; margin: 0 auto; page-break-inside: avoid; padding-bottom: 10px;">
        <p><strong>Nome:</strong> ${row.Cliente || 'N/A'}</p>
        <p><strong>Endereço:</strong> ${row.endereco || 'N/A'}</p>
        <p><strong>Telefone:</strong> ${row.Telefone || 'N/A'}</p>
        <p><strong>Itens:</strong> ${row.itens.map((item: any) => `${item.quantidade}x - ${item.produto.nome} - ${maskMoney(item.valorUnitario)}`).join("<br />")}</p>
        <p><strong>Valor:</strong> ${row.Valor || 'N/A'}</p>
        <p><strong>Pagamento:</strong> ${row.formaPagamento ? row.formaPagamento + " - " + (row.pago ? "Pago" : "Pendente") : 'N/A'}</p>
        ${row.observacao ? `<p><strong>Descrição:</strong> ${row.observacao}</p>` : ''}
        <hr style="border: 1px dashed #000; margin: 10px 0;" />
      </div>
    `).join("");

    if (isMobile()) {
      const doc = new jsPDF({
        unit: "mm",
        format: [58, 210],
      });

      let yOffset = 10;
      dataToPrint.forEach((row, index) => {
        doc.setFontSize(10);

        const nameText = doc.splitTextToSize(`Nome: ${row.Cliente || 'N/A'}`, 50);
        const addressText = doc.splitTextToSize(`Endereço: ${row.endereco || 'N/A'}`, 50);
        const phoneText = doc.splitTextToSize(`Telefone: ${row.Telefone || 'N/A'}`, 50);
        const itemsText = doc.splitTextToSize(`Itens: ${row.itens.map((item: any) => `${item.quantidade}x - ${item.produto.nome} - ${maskMoney(item.valorUnitario)}`).join(", ")}`, 50);
        const valueText = doc.splitTextToSize(`Valor: ${row.Valor || 'N/A'}`, 50);
        const paymentText = doc.splitTextToSize(`Pagamento: ${row.formaPagamento ? row.formaPagamento + " - " + (row.pago ? "Pago" : "Pendente") : 'N/A'}`, 50);
        const observacaoText = row.observacao ? doc.splitTextToSize(`Descrição: ${row.observacao}`, 50) : '';

        doc.text(nameText, 5, yOffset);
        yOffset += nameText.length * 4;

        doc.text(addressText, 5, yOffset);
        yOffset += addressText.length * 4;

        doc.text(phoneText, 5, yOffset);
        yOffset += phoneText.length * 4;

        doc.text(itemsText, 5, yOffset);
        yOffset += itemsText.length * 4;

        doc.text(valueText, 5, yOffset);
        yOffset += valueText.length * 4;

        doc.text(paymentText, 5, yOffset);
        yOffset += paymentText.length * 4;

        if (observacaoText) {
          doc.text(observacaoText, 5, yOffset);
          yOffset += observacaoText.length * 4;
        } else {
          yOffset += 10;
        }

        doc.setLineWidth(0.2);
        doc.line(5, yOffset, 53, yOffset);
        yOffset += 10;

        if (yOffset > 200) {
          doc.addPage();
          yOffset = 10;
        }
      });

      doc.save("pedidos.pdf");
    } else {
      const printWindow = window.open("", "_blank", "width=800,height=600");

      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Impressão</title>
              <style>
                @media print {
                  body {
                    margin: 0;
                    padding: 0;
                    width: 58mm;
                    font-family: Arial, sans-serif;
                  }
                  div {
                    page-break-inside: avoid;
                  }
                  hr {
                    border: 1px dashed #000;
                    margin: 5px 0;
                  }
                }
                body {
                  font-family: Arial, sans-serif;
                  font-size: 12px;
                  width: 58mm;
                  margin: 0 auto;
                }
              </style>
            </head>
            <body>
              ${printableContent}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.onload = () => {
          printWindow.print();
          printWindow.close();
        };
      } else {
        alert("Não foi possível abrir a janela de impressão. Verifique as configurações do navegador.");
      }
    }
    
    // Desativar modo de seleção após imprimir
    if (selectionMode && onSelectionChange) {
      onSelectionChange(new Set());
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-center justify-between mb-4">
        <Input
          placeholder="Pesquisar..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm-w-1/3 sm:w-auto w-full mb-2 sm:mb-0 "
        />
        <div className="flex flex-row gap-0 sm:gap-2 sm:justify-between w-full justify-between sm:w-auto">
          {addNewRecord && (
            <Button variant="default" className="rounded-lg text-white" onClick={addNewRecord}>
              <Plus className="h-4 w-4" />
              Adicionar novo registro
            </Button>
          )}
          {exportData && (
            <Button variant="default" className="rounded-lg text-white" onClick={exportDataToCSV}>
              <Download className="h-4 w-4" />
              Exportar
            </Button>
          )}
          {printerPedidos && (
            <Button variant="default" className="rounded-lg text-white" onClick={printData}>
              <Printer className="h-4 w-4" />
              Imprimir
            </Button>
          )}
          {enableSelection && (
            <Button 
              variant={selectionMode ? "destructive" : "default"} 
              className="rounded-lg text-white" 
              onClick={() => {
                if (onSelectionChange) {
                  onSelectionChange(new Set());
                }
              }}
            >
              {selectionMode ? "Cancelar" : "Selecionar"}
            </Button>
          )}
        </div>
      </div>

      {descriptionText && <span className="text-xl mb-4 font-bold ">{descriptionText}</span>}

      <div className="w-full overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-white">
            <tr>
              {enableSelection && selectionMode && (
                <th className="px-4 py-1 text-left sticky top-0 bg-violet-200 z-10">
                  <input
                    type="checkbox"
                    checked={selectedRows.size === sortedRows.length && sortedRows.length > 0}
                    onChange={handleSelectAll}
                    className="rounded"
                  />
                </th>
              )}
              {columns.map((column, index) => (
                <th
                  key={index}
                  className="px-4 py-1 text-left sticky top-0 bg-violet-200 z-10"
                >
                  <div className="flex items-center">
                    {column}
                    <Button
                      variant="link"
                      className="ml-2"
                      onClick={() => requestSort(column)}
                    >
                      ⇅
                    </Button>
                  </div>
                </th>
              ))}
              {actions.length > 0 && (
                <th className="px-4 py-1 text-left sticky top-0 bg-violet-200 z-10">Ações</th>
              )}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row, rowIndex) => (
              <React.Fragment key={rowIndex}>
                <tr className={rowIndex % 2 === 0 ? "bg-gray-100" : "bg-white"}>
                  {enableSelection && selectionMode && (
                    <td className={rowIndex % 2 === 0 ? "bg-gray-100 px-4 py-2" : "px-4 py-2 bg-white"}>
                      <input
                        type="checkbox"
                        checked={selectedRows.has(rowIndex)}
                        onChange={() => handleRowSelection(rowIndex)}
                        className="rounded"
                      />
                    </td>
                  )}
                  {columns.map((column, colIndex) => (
                    <td
                      key={colIndex}
                      className={rowIndex % 2 === 0 ? "bg-gray-100 px-4 py-2" : "px-4 py-2 bg-white"}
                    >
                      {row[column]}
                    </td>
                  ))}
                  {actions.length > 0 && (
                    <td className="px-4 py-2">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          {actions.map((action, actionIndex) => (
                            <DropdownMenuItem
                              key={actionIndex}
                              onClick={() => action.onClick(row, rowIndex)}
                            >
                              {action.label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  )}
                </tr>
                {expandedRows.has(rowIndex) && (
                  <tr>
                    <td colSpan={columns.length + (actions.length > 0 ? 1 : 0)} className="px-4 py-2 bg-gray-50">
                      <div className="p-4 bg-gray-100 rounded-md">
                        <strong>Descrição:</strong>
                        <p>{row.description}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}