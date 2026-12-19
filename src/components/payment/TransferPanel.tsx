import { Check, Copy, Loader2, RefreshCw, TimerReset } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatCountdown, useCountdown } from '../../hooks/useCountdown';

type TransferStatus = 'menunggu' | 'memeriksa' | 'terverifikasi' | 'kedaluwarsa';

interface TransferPanelProps {
  totalAmount: number;
  onVerified: (reference: string) => void;
  onInvalidated: () => void;
}

const BANKS = [
  { code: '01', label: 'BCA' },
  { code: '02', label: 'Mandiri' },
  { code: '03', label: 'BRI' },
  { code: '04', label: 'BNI' },
];

const COPY_LABEL = 'Salin Nomor VA';

export function buildVirtualAccount(bankCode: string, total: number): string {
  const digits = `8808${bankCode}${String(total).padStart(10, '0')}`;
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function TransferPanel({ totalAmount, onVerified, onInvalidated }: TransferPanelProps) {
  const [bankCode, setBankCode] = useState('');
  const [status, setStatus] = useState<TransferStatus>('menunggu');
  const [copyLabel, setCopyLabel] = useState(COPY_LABEL);
  const { remaining, isExpired, reset } = useCountdown(300);
  const verifyTimer = useRef<number | null>(null);
  const copyTimer = useRef<number | null>(null);
  const statusRef = useRef<TransferStatus>(status);
  statusRef.current = status;

  const bank = BANKS.find((item) => item.code === bankCode) ?? null;
  const virtualAccount = bank ? buildVirtualAccount(bank.code, totalAmount) : '';

  useEffect(() => {
    return () => {
      if (verifyTimer.current !== null) window.clearTimeout(verifyTimer.current);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (isExpired && status !== 'terverifikasi' && status !== 'kedaluwarsa') {
      setStatus('kedaluwarsa');
    }
  }, [isExpired, status]);

  const handleSelectBank = (code: string) => {
    if (status === 'memeriksa') return;
    if (code !== bankCode) {
      if (status === 'terverifikasi') onInvalidated();
      setBankCode(code);
      setStatus('menunggu');
      reset();
    }
  };

  const handleCopy = async () => {
    const digits = virtualAccount.replace(/\s/g, '');
    try {
      if (!navigator.clipboard) throw new Error('Clipboard tidak tersedia');
      await navigator.clipboard.writeText(digits);
      setCopyLabel('Tersalin');
    } catch {
      setCopyLabel('Gagal menyalin, salin manual');
    }

    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => {
      copyTimer.current = null;
      setCopyLabel(COPY_LABEL);
    }, 2000);
  };

  const handleCheck = () => {
    if (!bank || status !== 'menunggu') return;
    setStatus('memeriksa');
    verifyTimer.current = window.setTimeout(() => {
      verifyTimer.current = null;
      if (statusRef.current !== 'memeriksa') return;
      setStatus('terverifikasi');
      onVerified(`${bank.label} · VA ${virtualAccount}`);
    }, 1500);
  };

  const handleRegenerate = () => {
    setStatus('menunggu');
    reset();
  };

  return (
    <div className="space-y-4">
      <div className="text-sm font-semibold text-[#17212B]">Transfer Bank</div>

      <div className="space-y-2">
        <div className="text-sm font-semibold text-[#17212B]">Pilih Bank Tujuan</div>
        <div className="grid grid-cols-2 gap-2.5">
          {BANKS.map((item) => {
            const active = bankCode === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => handleSelectBank(item.code)}
                disabled={status === 'memeriksa'}
                className={`min-h-[48px] px-3 rounded-[10px] border text-sm font-bold transition-colors disabled:opacity-60 ${
                  active
                    ? 'bg-[#16324F] text-white border-[#16324F]'
                    : 'bg-white text-[#16324F] border-[#AAB7C4] hover:border-[#245477] hover:bg-[#F5F7FA]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {bank ? (
        <div className="p-4 rounded-[10px] bg-[#EDF4FF] border border-[#AAB7C4] space-y-2">
          <div className="text-sm text-[#526171]">Nomor Virtual Account {bank.label}</div>
          <div className="text-[20px] font-bold text-[#16324F] tnum select-all">
            {virtualAccount}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] text-[#16324F] text-sm font-semibold inline-flex items-center gap-2 hover:border-[#245477] hover:bg-[#F5F7FA] transition-colors"
          >
            <Copy className="w-4 h-4" aria-hidden="true" />
            <span>{copyLabel}</span>
          </button>
          <p className="text-xs text-[#526171]">a.n. Veloce Retail Utility</p>
        </div>
      ) : (
        <div className="p-4 rounded-[10px] bg-[#F5F7FA] border border-[#AAB7C4] text-sm text-[#526171]">
          Pilih bank untuk melihat nomor tujuan transfer.
        </div>
      )}

      {status === 'terverifikasi' ? (
        <div className="p-4 rounded-[10px] bg-[#DDF3E6] border border-[#12623A] text-[#12623A] flex items-start gap-3">
          <Check className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <div className="font-bold">Transfer terverifikasi</div>
            <div className="text-sm tnum">
              {bank?.label} · VA {virtualAccount}
            </div>
          </div>
        </div>
      ) : status === 'kedaluwarsa' ? (
        <div className="p-4 rounded-[10px] bg-[#FDE8E7] border border-[#9E1B16] text-[#9E1B16] space-y-3">
          <div>
            <div className="font-bold">Nomor VA kedaluwarsa</div>
            <div className="text-sm">Waktu transfer habis. Buat nomor baru untuk melanjutkan.</div>
          </div>
          <button
            type="button"
            onClick={handleRegenerate}
            className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#9E1B16] text-[#9E1B16] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#FDE8E7] transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Buat Ulang Nomor VA</span>
          </button>
        </div>
      ) : (
        <>
          {bank && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[10px] bg-[#EDF4FF] border border-[#AAB7C4]">
              <span className="text-sm font-semibold text-[#526171] inline-flex items-center gap-2">
                <TimerReset className="w-4 h-4" aria-hidden="true" />
                Berlaku
              </span>
              <span className="text-lg font-bold text-[#16324F] tnum">
                {formatCountdown(remaining)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleCheck}
            disabled={!bank || status !== 'menunggu'}
            className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#16324F] text-[#16324F] text-base font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#EDF4FF] disabled:bg-[#E2E7EC] disabled:text-[#526171] disabled:border-[#AAB7C4] transition-colors"
          >
            {status === 'memeriksa' ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Memeriksa transfer…</span>
              </>
            ) : (
              <span>Cek Status Transfer</span>
            )}
          </button>
        </>
      )}
    </div>
  );
}
