import React from 'react';
import { Record, ValidationError } from '../types/records';
import { Trash2, CreditCard as Edit, Eye, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';

interface RecordsTableProps {
  records: Record[];
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
  onView: (index: number) => void;
  errors: ValidationError[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isSearching?: boolean;
  searchQuery?: string;
}

export const RecordsTable: React.FC<RecordsTableProps> = ({
  records,
  onEdit,
  onRemove,
  onView,
  errors,
  currentPage,
  totalPages,
  onPageChange,
  isSearching = false,
  searchQuery = ''
}) => {
  const [expandedRows, setExpandedRows] = React.useState<Set<number>>(new Set());

  const toggleExpanded = (index: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedRows(newExpanded);
  };

  const hasError = (recordIndex: number) => {
    const prefix = `record_${recordIndex}`;
    return errors.some(error => error.field.startsWith(prefix));
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('sr-RS');
  };

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('sr-RS', { minimumFractionDigits: 2 });
  };

  const getGlobalIndex = (localIndex: number) => {
    return (currentPage - 1) * 20 + localIndex;
  };

  const getDisplayNumber = (record: Record, fallbackIndex: number) => {
    if (record.sequence_number !== undefined && record.sequence_number !== null) {
      return record.sequence_number;
    }
    return fallbackIndex + 1;
  };

  if (records.length === 0) {
    return (
      <div className="bg-white p-12 rounded-lg shadow-sm border border-gray-200 text-center">
        {isSearching ? (
          <>
            <p className="text-gray-500 mb-2">Nema rezultata za pretragu: <strong>"{searchQuery}"</strong></p>
            <p className="text-sm text-gray-400">Pokušajte sa drugim pojmom pretrage</p>
          </>
        ) : (
          <p className="text-gray-500 mb-4">Još nema zapisa. Dodajte prvi zapis da počnete.</p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Pregled zapisa</h3>
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">Kliknite na red za uređivanje ili pregled detalja</p>
          {totalPages > 1 && (
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                Stranica {currentPage} od {totalPages}
              </span>
            </div>
          )}
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                #
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Kod razloga
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Spoljašnji ID
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Primalac
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Broj računa
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Datum fakture
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Datum dospeća
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Iznos
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Program
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Ekonomska klas.
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Hitno
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Akcije
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {records.map((record, index) => {
              const globalIndex = getGlobalIndex(index);
              const isExpanded = expandedRows.has(globalIndex);
              
              return (
                <React.Fragment key={record.id}>
                  <tr
                    className={`hover:bg-gray-50 ${
                      hasError(globalIndex) ? 'bg-red-50 border-l-4 border-red-400' : ''
                    }`}
                  >
                    <td className="px-3 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {getDisplayNumber(record, globalIndex)}
                      {hasError(globalIndex) && (
                        <span className="ml-1 text-red-500" title="Ima greške">⚠️</span>
                      )}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.reason_code || '-'}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.external_id || <span className="text-gray-400 italic">auto</span>}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900 max-w-xs truncate">
                      {record.recipient || '-'}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.account_number || '-'}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(record.invoice_date)}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(record.due_date)}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {formatAmount(record.item.amount)}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.item.program_code || '-'}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.item.economic_classification_code || '-'}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.item.urgent_payment ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          Da
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          Ne
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpanded(index);
                          }}
                          className="text-gray-600 hover:text-gray-800 p-1 hover:bg-gray-50 rounded"
                          title={expandedRows.has(index) ? "Sakrij detalje" : "Prikaži detalje"}
                        >
                          {expandedRows.has(index) ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onView(globalIndex);
                          }}
                          className="text-blue-600 hover:text-blue-800 p-1 hover:bg-blue-50 rounded"
                          title="Pregled"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(globalIndex);
                          }}
                          className="text-green-600 hover:text-green-800 p-1 hover:bg-green-50 rounded"
                          title="Uredi"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemove(globalIndex);
                          }}
                          className="text-red-600 hover:text-red-800 p-1 hover:bg-red-50 rounded"
                          title="Obriši"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  
                  {expandedRows.has(index) && (
                    <tr className="bg-gray-50">
                      <td colSpan={12} className="px-6 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                          <div className="space-y-2">
                            <h4 className="font-medium text-gray-900 border-b pb-1">Dodatni podaci obaveze</h4>
                            <div><span className="font-medium">Broj fakture:</span> {record.invoice_number || '-'}</div>
                            <div><span className="font-medium">Tip fakture:</span> {record.invoice_type || '-'}</div>
                            <div><span className="font-medium">Broj ugovora:</span> {record.contract_number || '-'}</div>
                            <div><span className="font-medium">Kod plaćanja:</span> {record.payment_code || '-'}</div>
                            <div><span className="font-medium">Model kredita:</span> {record.credit_model || '-'}</div>
                            <div><span className="font-medium">Ref. broj kredita:</span> {record.credit_reference_number || '-'}</div>
                            <div><span className="font-medium">Osnov plaćanja:</span> {record.payment_basis || '-'}</div>
                          </div>
                          
                          <div className="space-y-2">
                            <h4 className="font-medium text-gray-900 border-b pb-1">Budžetski podaci</h4>
                            <div><span className="font-medium">ID korisnika budžeta:</span> {record.item.budget_user_id || '-'}</div>
                            <div><span className="font-medium">Kod projekta:</span> {record.item.project_code || '-'}</div>
                            <div><span className="font-medium">Kod izvora finansiranja:</span> {record.item.source_of_funding_code || '-'}</div>
                            <div><span className="font-medium">Kod funkcije:</span> {record.item.function_code || '-'}</div>
                            <div><span className="font-medium">Račun evidentiranja:</span> {record.item.recording_account || '-'}</div>
                            <div><span className="font-medium">Račun knjiženja:</span> {record.item.posting_account || '-'}</div>
                          </div>
                          
                          <div className="space-y-2">
                            <h4 className="font-medium text-gray-900 border-b pb-1">Datumi i plaćanje</h4>
                            <div><span className="font-medium">Očekivani datum plaćanja:</span> {formatDate(record.item.expected_payment_date)}</div>
                            <div><span className="font-medium">Hitno plaćanje:</span> 
                              {record.item.urgent_payment ? (
                                <span className="ml-1 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">Da</span>
                              ) : (
                                <span className="ml-1 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">Ne</span>
                              )}
                            </div>
                            <div><span className="font-medium">Mesto primaoca:</span> {record.recipient_place || '-'}</div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6 text-sm text-gray-600">
            <span>Ukupno zapisa: <strong>{records.length}</strong></span>
            <span>
              Ukupan iznos: <strong>{formatAmount(records.reduce((sum, r) => sum + r.item.amount, 0))}</strong>
            </span>
          </div>
          
          {totalPages > 1 && (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-md border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              
              <div className="flex items-center space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => onPageChange(pageNum)}
                      className={`px-3 py-1 rounded-md text-sm ${
                        currentPage === pageNum
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-md border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};