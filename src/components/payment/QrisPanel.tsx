import { Check, Loader2, RefreshCw, TimerReset } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatCountdown, useCountdown } from '../../hooks/useCountdown';

const GRID_SIZE = 21;
const QR_PIXELS = 168;

type QrisStatus = 'menunggu' | 'memeriksa' | 'terverifikasi' | 'kedaluwarsa';

interface QrisPanelProps {
  totalAmount: number;
  onVerified: (reference: string) => void;
}

function makeReference(total: number): string {
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `QRIS-${total}-${suffix}`;
}

function buildCells(seed: number): boolean[][] {
  const cells: boolean[][] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    const line: boolean[] = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      line.push((row * 37 + col * 61 + seed * 13) % 11 < 5);
    }
    cells.push(line);
  }

  const finders: Array<[number, number]> = [
    [0, 0],
    [0, GRID_SIZE - 7],
    [GRID_SIZE - 7, 0],
  ];

  for (const [originRow, originCol] of finders) {
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 7; col++) {
        const isBorder = row === 0 || row === 6 || col === 0 || col === 6;
        const isCore = row >= 2 && row <= 4 && col >= 2 && col <= 4;
        cells[originRow + row][originCol + col] = isBorder || isCore;
      }
    }
  }

  return cells;
}

export function QrisPanel({ totalAmount, onVerified }: QrisPanelProps) {
  const [reference, setReference] = useState(() => makeReference(totalAmount));
  const [status, setStatus] = useState<QrisStatus>('menunggu');
  const [verifiedAt, setVerifiedAt] = useState('');
  const { remaining, isExpired, reset } = useCountdown(300);
  const timerRef = useRef<number | null>(null);
  const statusRef = useRef<QrisStatus>(status);
  statusRef.current = status;

  const cells = useMemo(() => {
    const seed = reference.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return buildCells(seed);
  }, [reference]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isExpired && status !== 'terverifikasi' && status !== 'kedaluwarsa') {
      setStatus('kedaluwarsa');
    }
  }, [isExpired, status]);

  const handleCheck = () => {
    if (status !== 'menunggu') return;
    setStatus('memeriksa');
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (statusRef.current !== 'memeriksa') return;
      setStatus('terverifikasi');
      setVerifiedAt(
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      );
      onVerified(`QRIS · Ref ${reference}`);
    }, 1500);
  };

  const handleRegenerate = () => {
    setReference(makeReference(totalAmount));
    setStatus('menunggu');
    reset();
  };

  return (
    <div className="space-y-4">
      <div className="text-sm font-semibold text-[#17212B]">Pindai Kode QRIS</div>

      <div className="flex justify-center">
        <div
          className="p-2 rounded-[10px] border border-[#AAB7C4] bg-white"
          style={{ width: QR_PIXELS, height: QR_PIXELS }}
          role="img"
          aria-label="Kode QR pembayaran, contoh tampilan"
        >
          <div
            className="grid w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
            }}
          >
            {cells.map((row, rowIndex) =>
              row.map((dark, colIndex) => (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  style={{ backgroundColor: dark ? '#16324F' : 'transparent' }}
                />
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-1">
        <span className="text-sm text-[#526171]">Kode Referensi</span>
        <span className="text-base font-bold text-[#16324F] tnum">{reference}</span>
      </div>

      {status === 'terverifikasi' ? (
        <div className="p-4 rounded-[10px] bg-[#DDF3E6] border border-[#12623A] text-[#12623A] flex items-start gap-3">
          <Check className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <div className="font-bold">Pembayaran diterima</div>
            <div className="text-sm text-[#12623A]">
              QRIS terverifikasi pukul {verifiedAt} WIB.
            </div>
          </div>
        </div>
      ) : status === 'kedaluwarsa' ? (
        <div className="p-4 rounded-[10px] bg-[#FDE8E7] border border-[#9E1B16] text-[#9E1B16] space-y-3">
          <div>
            <div className="font-bold">Kode kedaluwarsa</div>
            <div className="text-sm">Waktu pembayaran habis. Buat kode baru untuk melanjutkan.</div>
          </div>
          <button
            type="button"
            onClick={handleRegenerate}
            className="min-h-[48px] px-4 rounded-[10px] bg-white border border-[#9E1B16] text-[#9E1B16] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#FDE8E7] transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Buat Ulang Kode</span>
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-[10px] bg-[#EDF4FF] border border-[#AAB7C4]">
            <span className="text-sm font-semibold text-[#526171] inline-flex items-center gap-2">
              <TimerReset className="w-4 h-4" aria-hidden="true" />
              Berlaku
            </span>
            <span className="text-lg font-bold text-[#16324F] tnum">
              {formatCountdown(remaining)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCheck}
            disabled={status === 'memeriksa'}
            className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#16324F] text-[#16324F] text-base font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#EDF4FF] disabled:bg-[#E2E7EC] disabled:text-[#526171] disabled:border-[#AAB7C4] transition-colors"
          >
            {status === 'memeriksa' ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Memeriksa pembayaran…</span>
              </>
            ) : (
              <span>Cek Status Pembayaran</span>
            )}
          </button>
        </>
      )}
    </div>
  );
}
