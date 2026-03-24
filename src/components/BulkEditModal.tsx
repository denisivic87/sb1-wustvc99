import React, { useState } from 'react';
import { X } from 'lucide-react';

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (updates: BulkEditData) => void;
  recordCount: number;
}

export interface BulkEditData {
  invoice_number?: string;
  invoice_type?: string;
  invoice_date?: string;
  due_date?: string;
  expected_payment_date?: string;
  contract_number?: string;
  payment_basis?: string;
}

export const BulkEditModal: React.FC<BulkEditModalProps> = ({
  isOpen,
  onClose,
  onApply,
  recordCount
}) => {
  const [updates, setUpdates] = useState<BulkEditData>({});

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Filter out empty values
    const filteredUpdates = Object.entries(updates).reduce((acc, [key, value]) => {
      if (value && value.trim() !== '') {
        acc[key as keyof BulkEditData] = value;
      }
      return acc;
    }, {} as BulkEditData);

    if (Object.keys(filteredUpdates).length === 0) {
      alert('Molimo unesite najmanje jedno polje za izmenu.');
      return;
    }

    onApply(filteredUpdates);
    onClose();
    setUpdates({});
  };

  const handleClose = () => {
    onClose();
    setUpdates({});
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[95vh] overflow-y-auto my-4">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            Grupno menjanje podataka
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-md"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6">
          <div className="mb-4 p-3 sm:p-4 bg-blue-50 rounded-lg">
            <p className="text-xs sm:text-sm text-blue-800">
              <strong>Napomena:</strong> Ove izmene će biti primenjene na svih <strong>{recordCount}</strong> zapisa.
              Ostavite polja prazna ako ne želite da ih menjate.
            </p>
          </div>

          <div className="space-y-3 sm:space-y-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Broj fakture
              </label>
              <input
                type="text"
                value={updates.invoice_number || ''}
                onChange={(e) => setUpdates({ ...updates, invoice_number: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Unesite novi broj fakture za sve zapise"
              />
              <p className="text-xs text-gray-500 mt-1 hidden sm:block">
                Spoljašnji ID će se automatski ažurirati kombinovanjem postojećeg ID-a i novog broja fakture
              </p>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Tip fakture
              </label>
              <input
                type="text"
                value={updates.invoice_type || ''}
                onChange={(e) => setUpdates({ ...updates, invoice_type: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Unesite tip fakture za sve zapise"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Datum fakture
              </label>
              <input
                type="date"
                value={updates.invoice_date || ''}
                onChange={(e) => setUpdates({ ...updates, invoice_date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Datum dospeća
              </label>
              <input
                type="date"
                value={updates.due_date || ''}
                onChange={(e) => setUpdates({ ...updates, due_date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Očekivani datum plaćanja
              </label>
              <input
                type="date"
                value={updates.expected_payment_date || ''}
                onChange={(e) => setUpdates({ ...updates, expected_payment_date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Broj ugovora
              </label>
              <input
                type="text"
                value={updates.contract_number || ''}
                onChange={(e) => setUpdates({ ...updates, contract_number: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Unesite broj ugovora za sve zapise"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Osnov plaćanja
              </label>
              <input
                type="text"
                value={updates.payment_basis || ''}
                onChange={(e) => setUpdates({ ...updates, payment_basis: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Unesite osnov plaćanja za sve zapise"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end space-y-2 sm:space-y-0 sm:space-x-3 mt-6 pt-4 sm:pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Otkaži
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:from-blue-700 hover:to-cyan-700 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Primeni izmene
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};