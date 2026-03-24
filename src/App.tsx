import React, { useState, useEffect } from 'react';
import { Plus, Download, Trash2, AlertTriangle, Table, Hash, FileText, Upload, RefreshCw, CheckCircle } from 'lucide-react';
import { CreditCard as Edit } from 'lucide-react';
import { Header, Record, ValidationError } from './types/records';
import { LoginCredentials, AdminCredentials, AuthState } from './types/auth';
import { HeaderForm } from './components/HeaderForm';
import { RecordForm } from './components/RecordForm';
import { RecordsTable } from './components/RecordsTable';
import { RecordModal } from './components/RecordModal';
import { BulkEditModal } from './components/BulkEditModal';
import { RestartConfirmModal } from './components/RestartConfirmModal';
import { LoginForm } from './components/LoginForm';
import { AdminLoginForm } from './components/AdminLoginForm';
import { AdminDashboard } from './components/AdminDashboard';
import { SearchBar } from './components/SearchBar';
import { SequenceIntegrityMonitor } from './components/SequenceIntegrityMonitor';
import { generateXML, downloadXML } from './utils/xmlGenerator';
import { importXMLFile } from './utils/xmlParser';
import { validateAll } from './utils/validation';
import {
  initializeAuth,
  authenticateAdmin,
  authenticateUser,
  getCurrentUser,
  setCurrentUser,
  logout,
  logActivity
} from './utils/auth';
import {
  saveHeader,
  loadHeader,
  saveRecords,
  loadRecords,
  loadPrefillEnabled,
  clearAllData,
} from './utils/storage';
import { restartExternalIds, validateExternalIds } from './services/externalIdService';
import { getRecordsFromDatabase } from './lib/database';

const recordsPerPage = 20;

function App() {
  // Helper function to sort records by sequence number
  const sortRecordsBySequence = (recordsList: Record[]): Record[] => {
    return [...recordsList].sort((a, b) => {
      const seqA = a.sequence_number ?? Number.MAX_SAFE_INTEGER;
      const seqB = b.sequence_number ?? Number.MAX_SAFE_INTEGER;

      if (seqA !== seqB) {
        return seqA - seqB;
      }

      const dateA = new Date(a.id).getTime();
      const dateB = new Date(b.id).getTime();
      return dateA - dateB;
    });
  };

  // Auth state
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    isAdmin: false
  });
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [authError, setAuthError] = useState<string>('');

  // Existing state
  const [header, setHeader] = useState<Header>(loadHeader());
  const [records, setRecords] = useState<Record[]>(loadRecords());
  const [allRecords, setAllRecords] = useState<Record[]>(loadRecords());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [prefillEnabled, setPrefillEnabled] = useState<boolean>(loadPrefillEnabled());
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit'>('view');
  const [selectedRecordIndex, setSelectedRecordIndex] = useState<number>(-1);
  const [editingRecord, setEditingRecord] = useState<Record | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'forms'>('table');
  const [bulkCount, setBulkCount] = useState<string>('1');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [showBulkEditModal, setShowBulkEditModal] = useState<boolean>(false);
  const [isRestartingIds, setIsRestartingIds] = useState<boolean>(false);
  const [isValidatingIds, setIsValidatingIds] = useState<boolean>(false);
  const [externalIdMessage, setExternalIdMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showRestartConfirm, setShowRestartConfirm] = useState<boolean>(false);

  // Initialize auth on app start
  useEffect(() => {
    initializeAuth();
    const currentUser = getCurrentUser();
    if (currentUser) {
      setAuthState({
        isAuthenticated: true,
        user: currentUser,
        isAdmin: false
      });
    }
  }, []);

  useEffect(() => {
    const loadedRecords = loadRecords();
    const sortedRecords = sortRecordsBySequence(loadedRecords);
    setAllRecords(sortedRecords);
    setRecords(sortedRecords);
  }, [authState.isAuthenticated]);

  useEffect(() => {
    if (authState.isAuthenticated && authState.user) {
      saveHeader(header);
      saveRecords(allRecords);
    }
  }, [header, allRecords, authState]);

  // Handle user login
  const handleUserLogin = (credentials: LoginCredentials) => {
    const user = authenticateUser(credentials);
    if (user) {
      setAuthState({
        isAuthenticated: true,
        user,
        isAdmin: false
      });
      setCurrentUser(user);
      setAuthError('');
      
      // Load user's specific data based on budget_user_id and treasury
      const userHeader = {
        ...loadHeader(),
        budget_user_id: user.budget_user_id,
        treasury: user.treasury
      };
      setHeader(userHeader);
    } else {
      setAuthError('Neispravno korisničko ime ili lozinka, ili je nalog neaktivan.');
    }
  };

  // Handle admin login
  const handleAdminLogin = (credentials: AdminCredentials) => {
    if (authenticateAdmin(credentials)) {
      setAuthState({
        isAuthenticated: true,
        user: null,
        isAdmin: true
      });
      setAuthError('');
      setShowAdminLogin(false);
    } else {
      setAuthError('Neispravni admin podaci.');
    }
  };

  // Handle logout
  const handleLogout = () => {
    logout();
    setAuthState({
      isAuthenticated: false,
      user: null,
      isAdmin: false
    });
    setShowAdminLogin(false);
    setAuthError('');
  };

  const createEmptyRecord = (): Record => ({
    id: Date.now().toString(),
    reason_code: '',
    external_id: '',
    recipient: '',
    recipient_place: '',
    account_number: '',
    invoice_number: '',
    invoice_type: '',
    invoice_date: '',
    due_date: '',
    contract_number: '',
    payment_code: '',
    credit_model: '',
    credit_reference_number: '',
    payment_basis: '',
    item: {
      budget_user_id: '',
      program_code: '',
      project_code: '',
      economic_classification_code: '',
      source_of_funding_code: '',
      function_code: '',
      amount: 0,
      recording_account: '',
      expected_payment_date: '',
      urgent_payment: false,
      posting_account: ''
    }
  });

  const createPrefillRecord = (lastRecord: Record): Record => {
    const newRecord = createEmptyRecord();
    
    if (prefillEnabled && lastRecord) {
      // Copy all fields except external_id, recipient, account_number
      return {
        ...newRecord,
        reason_code: lastRecord.reason_code,
        // external_id: '', // Keep empty
        // recipient: '', // Keep empty
        recipient_place: lastRecord.recipient_place,
        // account_number: '', // Keep empty
        invoice_number: lastRecord.invoice_number,
        invoice_type: lastRecord.invoice_type,
        invoice_date: lastRecord.invoice_date,
        due_date: lastRecord.due_date,
        contract_number: lastRecord.contract_number,
        payment_code: lastRecord.payment_code,
        credit_model: lastRecord.credit_model,
        credit_reference_number: lastRecord.credit_reference_number,
        payment_basis: lastRecord.payment_basis,
        item: { ...lastRecord.item }
      };
    }
    
    return newRecord;
  };

  const addRecords = (count: number = 1) => {
    const lastRecord = allRecords[allRecords.length - 1];
    const newRecords = [];

    for (let i = 0; i < count; i++) {
      const newRecord = lastRecord ? createPrefillRecord(lastRecord) : createEmptyRecord();
      newRecords.push(newRecord);
    }

    const updatedRecords = [...allRecords, ...newRecords];
    const sortedRecords = sortRecordsBySequence(updatedRecords);

    setAllRecords(sortedRecords);
    setRecords(sortedRecords);
    setSearchQuery('');
    setErrors([]);

    if (authState.user) {
      logActivity(authState.user.id, count, 0, 0);
    }

    const totalRecords = sortedRecords.length;
    const lastPage = Math.ceil(totalRecords / recordsPerPage);
    setCurrentPage(lastPage);
  };

  const handleBulkAdd = () => {
    const count = parseInt(bulkCount) || 1;
    if (count > 0 && count <= 100) { // Limit to 100 records at once
      addRecords(count);
      setBulkCount('1'); // Reset to 1
    }
  };

  const updateRecord = (index: number, updatedRecord: Record) => {
    const newAllRecords = [...allRecords];
    const actualIndex = allRecords.findIndex(r => r.id === updatedRecord.id);
    if (actualIndex >= 0) {
      newAllRecords[actualIndex] = updatedRecord;
      const sortedRecords = sortRecordsBySequence(newAllRecords);

      setAllRecords(sortedRecords);

      if (searchQuery) {
        const filtered = filterRecords(sortedRecords, searchQuery);
        setRecords(filtered);
      } else {
        setRecords(sortedRecords);
      }
    }
    setErrors([]);

    if (authState.user) {
      logActivity(authState.user.id, 0, 1, updatedRecord.item.amount);
    }
  };

  const handleViewRecord = (index: number) => {
    setSelectedRecordIndex(index);
    setEditingRecord(records[index]);
    setModalMode('view');
    setShowModal(true);
  };

  const handleEditRecord = (index: number) => {
    setSelectedRecordIndex(index);
    setEditingRecord({ ...records[index] });
    setModalMode('edit');
    setShowModal(true);
  };

  const handleSaveRecord = () => {
    if (editingRecord && selectedRecordIndex >= 0) {
      updateRecord(selectedRecordIndex, editingRecord);
      setShowModal(false);
      setEditingRecord(null);
      setSelectedRecordIndex(-1);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingRecord(null);
    setSelectedRecordIndex(-1);
  };

  const removeRecord = (index: number) => {
    if (confirm('Da li ste sigurni da želite da obrišete ovaj zapis?')) {
      const recordToRemove = records[index];
      const newAllRecords = allRecords.filter(r => r.id !== recordToRemove.id);
      const sortedRecords = sortRecordsBySequence(newAllRecords);

      setAllRecords(sortedRecords);

      if (searchQuery) {
        const filtered = filterRecords(sortedRecords, searchQuery);
        setRecords(filtered);
      } else {
        setRecords(sortedRecords);
      }
      setErrors([]);
    }
  };

  const clearAll = () => {
    if (confirm('Da li ste sigurni da želite da obrišete sve podatke? Ova akcija se ne može poništiti.')) {
      setRecords([]);
      setAllRecords([]);
      setSearchQuery('');
      setHeader(loadHeader());
      setErrors([]);
      clearAllData();
    }
  };

  const handleExport = () => {
    const validationErrors = validateAll(header, allRecords);

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    const xml = generateXML(header, allRecords);
    const filename = `commitments_${new Date().toISOString().split('T')[0]}.xml`;
    downloadXML(xml, filename);
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Molimo dozvolite pop-up prozore za ovu stranicu.');
      return;
    }

    const escapeHtml = (text: string) => {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    };

    const getHeaderTitle = () => {
      const budgetUserId = header.budget_user_id || (authState.user?.budget_user_id) || '';

      const titleMap: { [key: string]: string } = {
        '02126': 'ETS-Pristina',
        '02127': 'ETS-Mitrovica',
        '02128': 'ETS-Pec',
        '02129': 'ETS-Prizren',
        '02130': 'ETS-Gnjilane',
        '02131': 'ETS-Kosovska Mitrovica'
      };

      return titleMap[budgetUserId] || 'ETS';
    };

    const printContent = `<!DOCTYPE html>
<html lang="sr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(getHeaderTitle())} - ${escapeHtml(new Date().toLocaleDateString('sr-RS'))}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.4; }
    .header { margin-bottom: 20px; }
    .header-info { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 20px; }
    .header-item { padding: 10px; background: #f9fafb; border-radius: 5px; border: 1px solid #e5e7eb; }
    .header-item label { font-weight: bold; color: #374151; display: block; margin-bottom: 5px; }
    .header-item span { color: #6b7280; display: block; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 11px; }
    th { background-color: #f3f4f6; font-weight: bold; color: #1f2937; }
    .amount { text-align: right; font-weight: bold; font-family: 'Courier New', monospace; }
    .urgent-yes { background-color: #fef2f2; color: #dc2626; font-weight: bold; text-align: center; }
    .urgent-no { background-color: #f0fdf4; color: #16a34a; text-align: center; }
    .summary { margin-top: 20px; padding: 15px; background: #f9fafb; border-radius: 5px; border: 1px solid #e5e7eb; }
    .summary strong { color: #1f2937; }
    .no-print { margin-top: 30px; text-align: center; }
    .btn { padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 14px; font-weight: 500; margin: 0 5px; }
    .btn-primary { background: #3b82f6; color: white; }
    .btn-primary:hover { background: #2563eb; }
    .btn-secondary { background: #6b7280; color: white; }
    .btn-secondary:hover { background: #4b5563; }
    @media print {
      body { margin: 0; }
      .no-print { display: none; }
      table { page-break-inside: auto; }
      tr { page-break-inside: avoid; page-break-after: auto; }
    }
  </style>
</head>
<body>
  <div class="header">
    <p style="color: #6b7280; margin-bottom: 5px;">Datum izvoza: ${escapeHtml(new Date().toLocaleDateString('sr-RS'))}</p>
    ${authState.user ? `<p style="color: #059669; font-weight: 600; margin-bottom: 20px;">Korisnik: ${escapeHtml(authState.user.pdf_display_name || authState.user.username)} | Budžet: ${escapeHtml(authState.user.budget_user_id)} | Trezor: ${escapeHtml(authState.user.treasury)}</p>` : ''}
    <div class="header-info">
      <div class="header-item">
        <label>Kumulativni kod razloga:</label>
        <span>${escapeHtml(header.cumulative_reason_code || '-')}</span>
      </div>
      <div class="header-item">
        <label>Budžetska godina:</label>
        <span>${escapeHtml(header.budget_year || '-')}</span>
      </div>
      <div class="header-item">
        <label>ID korisnika budžeta:</label>
        <span>${escapeHtml(header.budget_user_id || '-')}</span>
      </div>
      <div class="header-item">
        <label>Kod valute:</label>
        <span>${escapeHtml(header.currency_code || '-')}</span>
      </div>
      <div class="header-item">
        <label>Trezor:</label>
        <span>${escapeHtml(header.treasury || '-')}</span>
      </div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Kod razloga</th>
        <th>Spoljašnji ID</th>
        <th>Primalac</th>
        <th>Mesto primaoca</th>
        <th>Broj računa</th>
        <th>Datum fakture</th>
        <th>Datum dospeća</th>
        <th>Iznos</th>
        <th>Program</th>
        <th>Ekon. klas.</th>
        <th>Hitno</th>
      </tr>
    </thead>
    <tbody>
      ${allRecords.map((record, index) => {
        const formatDate = (dateStr: string) => {
          if (!dateStr) return '-';
          try {
            return new Date(dateStr).toLocaleDateString('sr-RS');
          } catch {
            return dateStr;
          }
        };
        return `<tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(record.reason_code || '-')}</td>
          <td>${escapeHtml(record.external_id || 'auto')}</td>
          <td>${escapeHtml(record.recipient || '-')}</td>
          <td>${escapeHtml(record.recipient_place || '-')}</td>
          <td>${escapeHtml(record.account_number || '-')}</td>
          <td>${formatDate(record.invoice_date)}</td>
          <td>${formatDate(record.due_date)}</td>
          <td class="amount">${record.item.amount.toLocaleString('sr-RS', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td>${escapeHtml(record.item.program_code || '-')}</td>
          <td>${escapeHtml(record.item.economic_classification_code || '-')}</td>
          <td class="${record.item.urgent_payment ? 'urgent-yes' : 'urgent-no'}">${record.item.urgent_payment ? 'Da' : 'Ne'}</td>
        </tr>`;
      }).join('')}
    </tbody>
  </table>
  <div class="summary">
    <strong>Ukupno zapisa: ${allRecords.length}</strong><br>
    <strong>Ukupan iznos: ${allRecords.reduce((sum, r) => sum + r.item.amount, 0).toLocaleString('sr-RS', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${escapeHtml(header.currency_code)}</strong>
    ${authState.user ? `<br><br><span style="color: #6b7280; font-size: 12px;">Generisao: ${escapeHtml(authState.user.username)}</span>` : ''}
  </div>
  <div class="no-print">
    <button onclick="window.print()" class="btn btn-primary">Štampaj</button>
    <button onclick="window.close()" class="btn btn-secondary">Zatvori</button>
  </div>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  const handleImportXML = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.xml')) {
      alert('Molimo odaberite XML fajl');
      return;
    }

    setIsImporting(true);
    setErrors([]);

    try {
      const parsedData = await importXMLFile(file);

      const shouldReplace = allRecords.length === 0 ||
        confirm(`Trenutno imate ${allRecords.length} zapisa. Da li želite da:\n\n` +
                `• Kliknite "OK" da zamenite postojeće podatke\n` +
                `• Kliknite "Cancel" da dodate nove zapise uz postojeće`);

      if (shouldReplace) {
        setHeader(parsedData.header);

        const recordsWithSequence = parsedData.records.map((record, index) => ({
          ...record,
          sequence_number: index + 1
        }));

        const sortedRecords = sortRecordsBySequence(recordsWithSequence);

        setAllRecords(sortedRecords);
        setRecords(sortedRecords);
        setSearchQuery('');
        setCurrentPage(1);
      } else {
        const maxSequenceNumber = Math.max(
          ...allRecords.map(r => r.sequence_number || 0),
          0
        );

        const newRecords = parsedData.records.map((record, index) => ({
          ...record,
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          sequence_number: maxSequenceNumber + index + 1
        }));

        const combined = [...allRecords, ...newRecords];
        const sortedRecords = sortRecordsBySequence(combined);

        setAllRecords(sortedRecords);
        setRecords(sortedRecords);
        setSearchQuery('');

        const totalRecords = sortedRecords.length;
        const lastPage = Math.ceil(totalRecords / recordsPerPage);
        setCurrentPage(lastPage);
      }

      alert(`Uspešno učitano ${parsedData.records.length} zapisa iz XML fajla!`);
    } catch (error) {
      console.error('Import error:', error);
      alert(`Greška pri učitavanju XML fajla: ${error instanceof Error ? error.message : 'Nepoznata greška'}`);
    } finally {
      setIsImporting(false);
      event.target.value = '';
    }
  };

  const handleBulkEdit = (updates: any) => {
    const updatedRecords = allRecords.map(record => {
      const updatedRecord = { ...record };

      if (updates.invoice_number !== undefined) {
        updatedRecord.invoice_number = updates.invoice_number;
        updatedRecord.external_id = updatedRecord.external_id ||
          `${allRecords.indexOf(record) + 1}`.padStart(3, '0') +
          (updates.invoice_number ? '-' + updates.invoice_number : '');
      }
      if (updates.invoice_type !== undefined) updatedRecord.invoice_type = updates.invoice_type;
      if (updates.invoice_date !== undefined) updatedRecord.invoice_date = updates.invoice_date;
      if (updates.due_date !== undefined) updatedRecord.due_date = updates.due_date;
      if (updates.contract_number !== undefined) updatedRecord.contract_number = updates.contract_number;
      if (updates.payment_basis !== undefined) updatedRecord.payment_basis = updates.payment_basis;

      if (updates.expected_payment_date !== undefined) {
        updatedRecord.item = {
          ...updatedRecord.item,
          expected_payment_date: updates.expected_payment_date
        };
      }

      return updatedRecord;
    });

    const sortedRecords = sortRecordsBySequence(updatedRecords);

    setAllRecords(sortedRecords);

    if (searchQuery) {
      const filtered = filterRecords(sortedRecords, searchQuery);
      setRecords(filtered);
    } else {
      setRecords(sortedRecords);
    }
    setErrors([]);

    if (authState.user) {
      const totalAmount = sortedRecords.reduce((sum, r) => sum + r.item.amount, 0);
      logActivity(authState.user.id, 0, allRecords.length, totalAmount);
    }

    const changedFields = Object.keys(updates).length;
    alert(`Uspešno ažurirano ${changedFields} polja za ${allRecords.length} zapisa!`);
  };

  const filterRecords = (recordsList: Record[], query: string) => {
    if (!query.trim()) return recordsList;

    const lowerQuery = query.toLowerCase().trim();
    return recordsList.filter(record => {
      const searchableFields = [
        record.recipient || '',
        record.invoice_number || '',
        record.account_number || '',
        record.external_id || '',
        record.recipient_place || '',
        record.reason_code || '',
        record.contract_number || '',
        record.payment_basis || '',
        record.item?.program_code || '',
        record.item?.economic_classification_code || '',
        String(record.item?.amount || '')
      ];

      return searchableFields.some(field =>
        String(field).toLowerCase().includes(lowerQuery)
      );
    });
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);

    if (!query.trim()) {
      setRecords(allRecords);
    } else {
      const filtered = filterRecords(allRecords, query);
      setRecords(filtered);
    }
  };

  const handleRestartExternalIds = async () => {
    if (!authState.user) return;

    setShowRestartConfirm(true);
  };

  const confirmRestartExternalIds = async () => {
    if (!authState.user) return;

    setShowRestartConfirm(false);
    setIsRestartingIds(true);
    setExternalIdMessage(null);

    try {
      const count = await restartExternalIds(authState.user.id);

      const loadedRecords = await getRecordsFromDatabase(authState.user.id);
      const sortedRecords = sortRecordsBySequence(loadedRecords);
      setAllRecords(sortedRecords);
      setRecords(sortedRecords);

      setExternalIdMessage({
        type: 'success',
        text: `Restartovano! Spoljašnji ID-evi postavljeni od 1 do ${count}.`
      });

      setTimeout(() => setExternalIdMessage(null), 5000);
    } catch (error) {
      console.error('External ID restart error:', error);
      setExternalIdMessage({
        type: 'error',
        text: `Greška: ${error instanceof Error ? error.message : 'Nepoznata greška'}`
      });

      setTimeout(() => setExternalIdMessage(null), 5000);
    } finally {
      setIsRestartingIds(false);
    }
  };

  const handleValidateExternalIds = async () => {
    if (!authState.user) return;

    setIsValidatingIds(true);
    setExternalIdMessage(null);

    try {
      const result = await validateExternalIds(authState.user.id);

      if (result.isValid) {
        setExternalIdMessage({
          type: 'success',
          text: `Redni brojevi su ispravni! (1 do ${result.totalRecords})`
        });
      } else {
        const errorMessages: string[] = [];

        if (result.errors.missingNumbers.length > 0) {
          errorMessages.push(`Nedostaju brojevi: ${result.errors.missingNumbers.join(', ')}`);
        }

        if (result.errors.duplicates.length > 0) {
          errorMessages.push(`Duplikati: ${result.errors.duplicates.join(', ')}`);
        }

        if (result.errors.invalidFormats.length > 0) {
          errorMessages.push(`Pogrešan format: ${result.errors.invalidFormats.length} redova`);
        }

        setExternalIdMessage({
          type: 'error',
          text: `Pronađeni problemi:\n${errorMessages.join('\n')}`
        });
      }

      setTimeout(() => setExternalIdMessage(null), 5000);
    } catch (error) {
      console.error('External ID validation error:', error);
      setExternalIdMessage({
        type: 'error',
        text: `Greška: ${error instanceof Error ? error.message : 'Nepoznata greška'}`
      });

      setTimeout(() => setExternalIdMessage(null), 5000);
    } finally {
      setIsValidatingIds(false);
    }
  };

  const getTotalAmount = () => {
    return records.reduce((total, record) => total + record.item.amount, 0);
  };

  // Pagination logic
  const totalPages = Math.ceil(records.length / recordsPerPage);
  const startIndex = (currentPage - 1) * recordsPerPage;
  const endIndex = startIndex + recordsPerPage;
  const currentRecords = records.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Reset to first page when switching view modes
  useEffect(() => {
    setCurrentPage(1);
  }, [viewMode]);

  // Show login forms if not authenticated
  if (!authState.isAuthenticated) {
    if (showAdminLogin) {
      return (
        <AdminLoginForm
          onLogin={handleAdminLogin}
          onBack={() => setShowAdminLogin(false)}
          error={authError}
        />
      );
    }
    
    return (
      <LoginForm
        onLogin={handleUserLogin}
        onAdminLogin={() => setShowAdminLogin(true)}
        error={authError}
      />
    );
  }

  // Show admin dashboard if admin is logged in
  if (authState.isAdmin) {
    return <AdminDashboard onLogout={handleLogout} />;
  }

  // Regular user interface
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Izvoz XML zapisa
              </h1>
              <p className="text-gray-600">
                Kreiranje i upravljanje zapisima obaveza za XML izvoz
              </p>
              {authState.user && (
                <p className="text-sm text-blue-600 mt-1">
                  Prijavljen kao: <strong>{authState.user.username}</strong> | 
                  Budžet: <strong>{authState.user.budget_user_id}</strong> | 
                  Trezor: <strong>{authState.user.treasury}</strong>
                </p>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Odjavi se
            </button>
          </div>
        </div>

        {/* Error Display */}
        {errors.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-red-800 mb-2">
                  Molimo ispravite sledeće greške pre izvoza:
                </h3>
                <ul className="text-sm text-red-700 space-y-1">
                  {errors.map((error, index) => (
                    <li key={index}>• {error.message}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* External ID Message Display */}
        {externalIdMessage && (
          <div className={`border rounded-lg p-4 mb-6 ${
            externalIdMessage.type === 'success'
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-start">
              {externalIdMessage.type === 'success' ? (
                <CheckCircle className="h-5 w-5 text-green-400 mt-0.5 mr-3" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5 mr-3" />
              )}
              <div>
                <p className={`text-sm font-medium whitespace-pre-line ${
                  externalIdMessage.type === 'success' ? 'text-green-800' : 'text-red-800'
                }`}>
                  {externalIdMessage.text}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Header Form */}
        {authState.user && (
          <HeaderForm
            header={header}
            onChange={setHeader}
            errors={errors}
          />
        )}

        {/* Sequence Integrity Monitor */}
        {authState.user && allRecords.length > 0 && (
          <SequenceIntegrityMonitor
            userId={authState.user.id}
            onRepairComplete={() => {
              const loadedRecords = loadRecords();
              setAllRecords(loadedRecords);
              setRecords(loadedRecords);
            }}
          />
        )}

        {/* Search Bar */}
        {allRecords.length > 0 && (
          <SearchBar
            onSearch={handleSearch}
            placeholder="Pretražite po primaocu, broju fakture, broju računa, spoljašnjem ID-u ili mestu primaoca"
          />
        )}

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
          {/* Primary Actions */}
          <div className="p-4 border-b border-gray-100">
            <div className="space-y-3">
              {/* First Row */}
              <div className="flex flex-wrap items-center justify-center gap-3 lg:gap-4">
                <input
                  type="file"
                  accept=".xml"
                  onChange={handleImportXML}
                  disabled={isImporting}
                  className="hidden"
                  id="xml-import"
                />
                <label
                  htmlFor="xml-import"
                  className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200 cursor-pointer shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 ${
                    isImporting 
                      ? 'bg-gray-400 text-white cursor-not-allowed shadow-none transform-none' 
                      : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-700 hover:to-purple-700'
                  }`}
                >
                  <Upload className="h-4 w-4" />
                  <span>{isImporting ? 'Učitavam...' : 'Importuj XML'}</span>
                </label>
                
                <div className="flex items-center space-x-2 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl px-3 py-3 shadow-md border border-gray-200">
                  <Hash className="h-4 w-4 text-gray-500" />
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={bulkCount}
                    onChange={(e) => setBulkCount(e.target.value)}
                    className="w-16 px-2 py-1 text-sm border-0 bg-transparent focus:outline-none focus:ring-0 font-medium"
                    placeholder="1"
                  />
                  <button
                    onClick={handleBulkAdd}
                    className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-all duration-200 text-sm font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Dodaj {parseInt(bulkCount) > 1 ? `${bulkCount}` : ''}</span>
                  </button>
                </div>
              
              {records.length > 0 && (
                <button
                  onClick={handleExport}
                  className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  <Download className="h-4 w-4" />
                  <span>Izvezi XML</span>
                </button>
              )}
              </div>

              {/* Second Row */}
              {records.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-3 lg:gap-4">
                  <button
                    onClick={() => setViewMode(viewMode === 'table' ? 'forms' : 'table')}
                    className="flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 rounded-xl hover:from-gray-200 hover:to-gray-300 transition-all duration-200 font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 border border-gray-300"
                  >
                    <Table className="h-4 w-4" />
                    <span>{viewMode === 'table' ? 'Pregled formi' : 'Pregled tabele'}</span>
                  </button>

                  <button
                    onClick={() => setShowBulkEditModal(true)}
                    className="flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <Edit className="h-4 w-4" />
                    <span>Grupno menjanje</span>
                  </button>

                  <button
                    onClick={handleExportPDF}
                    className="flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-xl hover:from-orange-700 hover:to-red-700 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <FileText className="h-4 w-4" />
                    <span>PDF pregled</span>
                  </button>

                  <button
                    onClick={clearAll}
                    className="flex items-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl hover:from-red-700 hover:to-rose-700 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Obriši sve</span>
                  </button>

                  <button
                    onClick={handleRestartExternalIds}
                    disabled={isRestartingIds}
                    className={`flex items-center space-x-2 px-4 py-3 rounded-xl transition-all duration-200 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 ${
                      isRestartingIds
                        ? 'bg-gray-400 text-white cursor-not-allowed'
                        : 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700'
                    }`}
                  >
                    <RefreshCw className={`h-4 w-4 ${isRestartingIds ? 'animate-spin' : ''}`} />
                    <span>{isRestartingIds ? 'Restartovanje...' : 'Restartuj spoljašnje ID-eve'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Records */}
        <div className="mb-6">
          {viewMode === 'table' ? (
            <RecordsTable
              records={currentRecords}
              onEdit={handleEditRecord}
              onRemove={removeRecord}
              onView={handleViewRecord}
              errors={errors}
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              isSearching={searchQuery.trim() !== ''}
              searchQuery={searchQuery}
            />
          ) : (
            <div className="space-y-4">
              {currentRecords.length === 0 ? (
                <div className="bg-white p-12 rounded-lg shadow-sm border border-gray-200 text-center">
                  {searchQuery.trim() !== '' ? (
                    <>
                      <p className="text-gray-500 mb-2">Nema rezultata za pretragu: <strong>"{searchQuery}"</strong></p>
                      <p className="text-sm text-gray-400">Pokušajte sa drugim pojmom pretrage</p>
                    </>
                  ) : (
                    <>
                      <p className="text-gray-500 mb-4">Još nema zapisa. Dodajte prvi zapis da počnete.</p>
                      <button
                        onClick={() => addRecords(1)}
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors mx-auto"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Dodaj prvi zapis</span>
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <>
                  {currentRecords.map((record, localIndex) => {
                    const globalIndex = startIndex + localIndex;
                    return (
                      <RecordForm
                        key={record.id}
                        record={record}
                        index={globalIndex}
                        onChange={(updatedRecord) => updateRecord(globalIndex, updatedRecord)}
                        onRemove={() => removeRecord(globalIndex)}
                        errors={errors}
                      />
                    );
                  })}
                  
                  {totalPages > 1 && (
                    <div className="flex justify-center items-center space-x-4 py-6">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Prethodna
                      </button>
                      
                      <span className="text-gray-600">
                        Stranica {currentPage} od {totalPages}
                      </span>
                      
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Sledeća
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && editingRecord && (
          <RecordModal
            record={editingRecord}
            index={selectedRecordIndex}
            isOpen={showModal}
            mode={modalMode}
            onClose={handleCloseModal}
            onChange={setEditingRecord}
            onSave={handleSaveRecord}
            errors={errors}
          />
        )}

        {/* Bulk Edit Modal */}
        <BulkEditModal
          isOpen={showBulkEditModal}
          onClose={() => setShowBulkEditModal(false)}
          onApply={handleBulkEdit}
          recordCount={records.length}
        />

        {/* Restart Confirm Modal */}
        <RestartConfirmModal
          isOpen={showRestartConfirm}
          recordCount={allRecords.length}
          onConfirm={confirmRestartExternalIds}
          onCancel={() => setShowRestartConfirm(false)}
        />

        {/* Status Bar and Export */}
        {records.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div>
                  <span className="text-sm text-gray-600">Ukupno zapisa:</span>
                  <span className="ml-2 font-semibold text-gray-900">{records.length}</span>
                  {searchQuery && (
                    <span className="ml-2 text-xs text-blue-600">
                      (od {allRecords.length} ukupno)
                    </span>
                  )}
                  {totalPages > 1 && (
                    <span className="ml-2 text-xs text-gray-500">
                      (stranica {currentPage}/{totalPages})
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-sm text-gray-600">Ukupan iznos:</span>
                  <span className="ml-2 font-semibold text-gray-900">
                    {getTotalAmount().toLocaleString()} {header.currency_code}
                  </span>
                </div>
              </div>
              
              <button
                onClick={handleExport}
                className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium"
              >
                <Download className="h-4 w-4" />
                <span>Izvezi XML</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        {authState.user && (
          <div className="mt-12 text-center text-sm text-gray-500">
            <p>Podaci se automatski čuvaju za vaš nalog.</p>
          </div>
        )}
      </div>
    </div>
  );
}






export default App
