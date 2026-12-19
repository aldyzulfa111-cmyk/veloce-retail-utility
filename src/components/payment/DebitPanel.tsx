import { Check, CreditCard, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type DebitStatus = 'menunggu' | 'memeriksa' | 'terverifikasi';

interface DebitPanelProps {
  totalAmount: number;
  onVerified: (reference: string) => void;
  onInvalidated: () => void;
}

const TERMINALS = [
  { id: 'EDC-01', label: 'Kasir Utama' },
  { id: 'EDC-02', label: 'Kasir Servis' },
];

export function DebitPanel({ onVerified, onInvalidated }: DebitPanelProps) {
  const [terminal, setTerminal] = useState('');
  const [last4, setLast4] = useState('');
  const [status, setStatus] = useState<DebitStatus>('menunggu');
  const timerRef = useRef<number | null>(null);
  const statusRef = useRef<DebitStatus>(status);
  statusRef.current = status;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleTerminal = (id: string) => {
    if (status === 'memeriksa') return;
    setTerminal(id);
    if (status === 'terverifikasi') {
      setStatus('menunggu');
      onInvalidated();
    }
  };

  const handleDigits = (value: string) => {
    if (status === 'memeriksa') return;
    setLast4(value.replace(/\D/g, '').slice(0, 4));
    if (status === 'terverifikasi') {
      setStatus('menunggu');
      onInvalidated();
    }
  };

  const handleVerify = () => {
    if (!terminal || last4.length !== 4 || status !== 'menunggu') return;
    setStatus('memeriksa');
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (statusRef.current !== 'memeriksa') return;
      setStatus('terverifikasi');
      onVerified(`${terminal} · Kartu ****${last4}`);
    }, 1500);
  };

  return (
    <div className="space-y-4">
      <div className="text-sm font-semibold text-[#17212B]">Pembayaran Kartu Debit</div>

      <div className="space-y-2">
        <div className="text-sm font-semibold text-[#17212B]">Pilih Terminal EDC</div>
        <div className="grid grid-cols-2 gap-2.5">
          {TERMINALS.map((item) => {
            const active = terminal === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTerminal(item.id)}
                disabled={status === 'memeriksa'}
                className={`min-h-[64px] px-3 py-2 rounded-[10px] border flex flex-col items-center justify-center gap-0.5 transition-colors disabled:opacity-60 ${
                  active
                    ? 'bg-[#16324F] text-white border-[#16324F]'
                    : 'bg-white text-[#16324F] border-[#AAB7C4] hover:border-[#245477] hover:bg-[#F5F7FA]'
                }`}
              >
                <span className="text-sm font-bold tnum inline-flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                  {item.id}
                </span>
                <span className={`text-xs ${active ? 'text-[#AEC9ED]' : 'text-[#526171]'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="debit-last4" className="block text-sm font-semibold text-[#17212B]">
          4 Digit Terakhir Kartu
        </label>
        <input
          id="debit-last4"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={last4}
          disabled={status === 'memeriksa'}
          onChange={(event) => handleDigits(event.target.value)}
          placeholder="0000"
          className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#AAB7C4] text-[20px] font-bold text-[#16324F] tnum tracking-[0.3em] disabled:bg-[#F5F7FA]"
        />
        <p className="text-sm text-[#526171]">
          {last4.length === 4 ? (
            <span className="font-semibold text-[#16324F] tnum">**** {last4}</span>
          ) : (
            'Masukkan empat angka terakhir yang tertera pada kartu.'
          )}
        </p>
      </div>

      {status === 'terverifikasi' ? (
        <div className="p-4 rounded-[10px] bg-[#DDF3E6] border border-[#12623A] text-[#12623A] flex items-start gap-3">
          <Check className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <div className="font-bold">Kartu terverifikasi</div>
            <div className="text-sm tnum">
              {terminal} · ****{last4}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleVerify}
          disabled={!terminal || last4.length !== 4 || status !== 'menunggu'}
          className="w-full min-h-[48px] px-4 rounded-[10px] bg-white border border-[#16324F] text-[#16324F] text-base font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#EDF4FF] disabled:bg-[#E2E7EC] disabled:text-[#526171] disabled:border-[#AAB7C4] transition-colors"
        >
          {status === 'memeriksa' ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              <span>Memverifikasi kartu…</span>
            </>
          ) : (
            <span>Verifikasi Kartu</span>
          )}
        </button>
      )}
    </div>
  );
}
