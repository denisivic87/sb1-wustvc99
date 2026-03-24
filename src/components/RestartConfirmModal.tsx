import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface RestartConfirmModalProps {
  isOpen: boolean;
  recordCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RestartConfirmModal({
  isOpen,
  recordCount,
  onConfirm,
  onCancel
}: RestartConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="bg-yellow-100 rounded-full p-2">
                <AlertTriangle className="h-6 w-6 text-yellow-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Sigurni ste?</h2>
            </div>
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
              <p className="text-gray-800 font-medium mb-2">
                Ova akcija će PRENUMERISATI sve spoljašnje ID-eve:
              </p>

              <div className="space-y-3 text-sm text-gray-700">
                <div>
                  <span className="font-semibold">Trenutni ID-evi (sa rupama):</span>
                  <div className="ml-4 mt-1 font-mono text-gray-600">
                    (npr. 1-03/2026, 3-03/2026, 5-03/2026, 382-03/2026, ...)
                  </div>
                </div>

                <div>
                  <span className="font-semibold">Biće zamenjeni sa (redom od 1 do N):</span>
                  <div className="ml-4 mt-1 font-mono text-green-600">
                    1-03/2026, 2-03/2026, 3-03/2026, 4-03/2026, ...
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
              <ul className="text-sm text-gray-700 space-y-2">
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  <span>Svi ID-evi će biti postavljeni <strong>sekvencijalno od 1 do {recordCount}</strong></span>
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  <span>Format ostaje isti: <strong className="font-mono">broj-03/2026</strong></span>
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  <span>Promene se primenjuju na <strong>SVE zapise u bazi</strong></span>
                </li>
              </ul>
            </div>

            <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded">
              <p className="text-red-800 font-bold text-sm flex items-center">
                <AlertTriangle className="h-4 w-4 mr-2" />
                Ovo se NE može poništiti!
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
            <button
              onClick={onCancel}
              className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-semibold"
            >
              Otkaži
            </button>
            <button
              onClick={onConfirm}
              className="px-6 py-3 bg-gradient-to-r from-cyan-600 to-teal-600 text-white rounded-lg hover:from-cyan-700 hover:to-teal-700 transition-all font-semibold shadow-lg hover:shadow-xl"
            >
              Da, restartuj
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
