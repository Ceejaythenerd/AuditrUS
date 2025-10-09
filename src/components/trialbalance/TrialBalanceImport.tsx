import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle } from 'lucide-react';

interface TrialBalanceImportProps {
  engagementId: string;
  onSuccess: () => void;
}

interface ParsedRow {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

export function TrialBalanceImport({ engagementId, onSuccess }: TrialBalanceImportProps) {
  const { profile } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [summary, setSummary] = useState<{
    totalDebits: number;
    totalCredits: number;
    balanced: boolean;
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (
        selectedFile.type === 'text/csv' ||
        selectedFile.name.endsWith('.csv') ||
        selectedFile.type === 'application/vnd.ms-excel' ||
        selectedFile.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ) {
        setFile(selectedFile);
        setError('');
      } else {
        setError('Please upload a CSV or Excel file');
      }
    }
  };

  const parseCSV = async () => {
    if (!file) return;

    setParsing(true);
    setError('');

    try {
      const text = await file.text();
      const lines = text.split('\n').filter((line) => line.trim());

      if (lines.length < 2) {
        throw new Error('File must contain header row and at least one data row');
      }

      const rows: ParsedRow[] = [];
      let totalDebits = 0;
      let totalCredits = 0;

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map((v) => v.trim().replace(/"/g, ''));

        if (values.length < 4) continue;

        const debit = parseFloat(values[2]) || 0;
        const credit = parseFloat(values[3]) || 0;

        rows.push({
          accountCode: values[0],
          accountName: values[1],
          debit,
          credit,
        });

        totalDebits += debit;
        totalCredits += credit;
      }

      setParsedData(rows);
      setSummary({
        totalDebits,
        totalCredits,
        balanced: Math.abs(totalDebits - totalCredits) < 0.01,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to parse file');
    } finally {
      setParsing(false);
    }
  };

  const handleImport = async () => {
    if (!profile?.firm_id || parsedData.length === 0) return;

    setImporting(true);
    setError('');

    try {
      const records = parsedData.map((row) => ({
        firm_id: profile.firm_id!,
        engagement_id: engagementId,
        account_code: row.accountCode,
        account_name: row.accountName,
        debit_balance: row.debit,
        credit_balance: row.credit,
        account_category: categorizeAccount(row.accountName, row.accountCode),
      }));

      const { error: deleteError } = await supabase
        .from('trial_balances')
        .delete()
        .eq('engagement_id', engagementId);

      if (deleteError) throw deleteError;

      const { error: insertError } = await supabase
        .from('trial_balances')
        .insert(records);

      if (insertError) throw insertError;

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to import trial balance');
    } finally {
      setImporting(false);
    }
  };

  const categorizeAccount = (name: string, code: string): string => {
    const nameLower = name.toLowerCase();
    const codeNum = parseInt(code) || 0;

    if (nameLower.includes('cash') || nameLower.includes('bank')) return 'Cash';
    if (nameLower.includes('receivable') || nameLower.includes('ar ')) return 'Accounts Receivable';
    if (nameLower.includes('inventory')) return 'Inventory';
    if (nameLower.includes('payable') || nameLower.includes('ap ')) return 'Accounts Payable';
    if (nameLower.includes('revenue') || nameLower.includes('sales')) return 'Revenue';
    if (nameLower.includes('expense') || nameLower.includes('cost')) return 'Expenses';

    if (codeNum < 2000) return 'Assets';
    if (codeNum < 3000) return 'Liabilities';
    if (codeNum < 4000) return 'Equity';
    if (codeNum < 5000) return 'Revenue';
    return 'Expenses';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Import Trial Balance</h3>

        {!parsedData.length ? (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8">
              <div className="text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <FileSpreadsheet className="h-5 w-5" />
                  Choose CSV File
                </label>
                <input
                  id="file-upload"
                  type="file"
                  accept=".csv,.xls,.xlsx"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {file && (
                  <p className="mt-4 text-sm text-gray-600">
                    Selected: {file.name}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-900 font-medium mb-2">CSV Format Requirements:</p>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Column 1: Account Code</li>
                <li>Column 2: Account Name</li>
                <li>Column 3: Debit Balance</li>
                <li>Column 4: Credit Balance</li>
              </ul>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {file && (
              <button
                onClick={parseCSV}
                disabled={parsing}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {parsing ? 'Parsing...' : 'Parse File'}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">
                  {parsedData.length} accounts parsed
                </p>
                <p className="text-sm text-gray-600">
                  Debits: ${summary?.totalDebits.toLocaleString()} | Credits: $
                  {summary?.totalCredits.toLocaleString()}
                </p>
              </div>
              {summary?.balanced ? (
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle className="h-5 w-5" />
                  <span className="font-medium">Balanced</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertCircle className="h-5 w-5" />
                  <span className="font-medium">Out of Balance</span>
                </div>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Code
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Account Name
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      Debit
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      Credit
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {parsedData.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3 text-sm text-gray-900">{row.accountCode}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{row.accountName}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-900">
                        {row.debit > 0 ? row.debit.toLocaleString() : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-gray-900">
                        {row.credit > 0 ? row.credit.toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setParsedData([]);
                  setSummary(null);
                  setFile(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Start Over
              </button>
              <button
                onClick={handleImport}
                disabled={importing}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {importing ? 'Importing...' : 'Import to Engagement'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
