import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { NotFoundException } from '@zxing/library';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  RefreshCw,
  ScanBarcode,
  SwitchCamera,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SparePart } from '../types/retail';
import { formatRupiah } from '../utils/format';

interface BarcodeScannerModalProps {
  parts: SparePart[];
  onDetectPart: (part: SparePart) => void;
  onClose: () => void;
}

type CameraState = 'initializing' | 'active' | 'error';

interface ScanStatusBanner {
  type: 'success' | 'warning' | 'error';
  code: string;
  message: string;
}

function playBeep(success: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = success ? 1046 : 330;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (success ? 0.11 : 0.18));
    setTimeout(() => {
      void ctx.close();
    }, 300);
  } catch {
    // Ignore audio context restrictions
  }
}

export function BarcodeScannerModal({
  parts,
  onDetectPart,
  onClose,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const lastScanRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });

  const [cameraState, setCameraState] = useState<CameraState>('initializing');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [autoCloseOnScan, setAutoCloseOnScan] = useState<boolean>(false);
  const [banner, setBanner] = useState<ScanStatusBanner | null>(null);
  const [manualCode, setManualCode] = useState<string>('');
  const [retryToken, setRetryToken] = useState<number>(0);

  const handleDetectedCode = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;

      const now = Date.now();
      if (
        lastScanRef.current.code.toLowerCase() === code.toLowerCase() &&
        now - lastScanRef.current.time < 1800
      ) {
        return;
      }
      lastScanRef.current = { code, time: now };

      const matched = parts.find(
        (p) =>
          p.barcode.toLowerCase() === code.toLowerCase() ||
          p.sku.toLowerCase() === code.toLowerCase()
      );

      if (!matched) {
        playBeep(false);
        setBanner({
          type: 'error',
          code,
          message: `Kode "${code}" tidak ditemukan dalam katalog onderdil.`,
        });
        return;
      }

      if (matched.stock <= 0) {
        playBeep(false);
        setBanner({
          type: 'warning',
          code,
          message: `Stok habis untuk ${matched.name} (${matched.sku}).`,
        });
        return;
      }

      playBeep(true);
      onDetectPart(matched);
      setBanner({
        type: 'success',
        code,
        message: `Ditambahkan: ${matched.name} (${formatRupiah(matched.hargaJual)})`,
      });

      if (autoCloseOnScan) {
        setTimeout(() => {
          onClose();
        }, 450);
      }
    },
    [parts, onDetectPart, autoCloseOnScan, onClose]
  );

  useEffect(() => {
    let cancelled = false;
    const reader = new BrowserMultiFormatReader();

    async function startScanner() {
      setCameraState('initializing');
      setErrorMessage('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (!cancelled) {
          setCameraState('error');
          setErrorMessage(
            'Browser atau konteks halaman saat ini tidak mendukung akses kamera.'
          );
        }
        return;
      }

      try {
        const videoDevices = await BrowserMultiFormatReader.listVideoInputDevices();
        if (cancelled) return;
        setDevices(videoDevices);

        const activeDeviceId =
          selectedDeviceId ||
          videoDevices.find((d) => /back|rear|environment/i.test(d.label))?.deviceId ||
          videoDevices[0]?.deviceId ||
          undefined;

        if (!videoRef.current) return;

        const controls = await reader.decodeFromVideoDevice(
          activeDeviceId,
          videoRef.current,
          (result, error) => {
            if (cancelled) return;
            if (result) {
              handleDetectedCode(result.getText());
            } else if (error && !(error instanceof NotFoundException)) {
              // Ignore routine frame decode misses; NotFoundException fires on empty frames
            }
          }
        );

        if (cancelled) {
          controls.stop();
          return;
        }

        controlsRef.current = controls;
        setCameraState('active');
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Aktifkan izin kamera pada browser Anda atau gunakan input manual di bawah.'
            : err instanceof Error && err.name === 'NotFoundError'
            ? 'Tidak ada perangkat kamera yang terdeteksi pada perangkat ini.'
            : 'Gagal membuka aliran kamera perangkat. Pastikan kamera tidak sedang dipakai aplikasi lain.';
        setCameraState('error');
        setErrorMessage(msg);
      }
    }

    void startScanner();

    return () => {
      cancelled = true;
      if (controlsRef.current) {
        controlsRef.current.stop();
        controlsRef.current = null;
      }
    };
  }, [selectedDeviceId, retryToken, handleDetectedCode]);

  const handleCycleCamera = () => {
    if (devices.length <= 1) return;
    const currentIndex = devices.findIndex((d) => d.deviceId === selectedDeviceId);
    const nextIndex = (currentIndex + 1) % devices.length;
    setSelectedDeviceId(devices[nextIndex].deviceId);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    lastScanRef.current = { code: '', time: 0 };
    handleDetectedCode(manualCode);
    setManualCode('');
  };

  const sampleParts = parts.filter((p) => p.stock > 0).slice(0, 3);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#001D37]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-scanner-title"
    >
      <div className="w-full max-w-[600px] bg-white border border-[#AAB7C4] rounded-[14px] floating-surface overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#16324F] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Camera className="w-6 h-6 text-[#F59A23] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="barcode-scanner-title" className="text-[20px] font-bold leading-tight truncate">
                Pemindai Barcode Kamera
              </h2>
              <p className="text-sm text-[#AEC9ED] truncate">
                Arahkan barcode atau label SKU onderdil ke dalam bingkai kamera
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[48px] min-h-[48px] -mr-2 flex items-center justify-center rounded-[10px] text-white hover:bg-[#245477] transition-colors shrink-0"
            aria-label="Tutup pemindai kamera"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Camera Viewfinder */}
          <div className="relative w-full aspect-[16/10] bg-[#0D1D2A] rounded-[10px] border border-[#AAB7C4] overflow-hidden flex items-center justify-center">
            <video
              ref={videoRef}
              className={`w-full h-full object-cover ${
                cameraState === 'active' ? 'block' : 'hidden'
              }`}
              muted
              playsInline
              autoPlay
            />

            {/* Target Reticle Overlay when active */}
            {cameraState === 'active' && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8">
                <div className="w-full max-w-[340px] h-[140px] relative border border-white/40 rounded-[10px]">
                  <span className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-[#F59A23] rounded-tl-[8px]" />
                  <span className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-[#F59A23] rounded-tr-[8px]" />
                  <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-[#F59A23] rounded-bl-[8px]" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-[#F59A23] rounded-br-[8px]" />
                  <div className="absolute inset-x-4 top-1/2 h-[2px] bg-[#F59A23]/80" />
                </div>
              </div>
            )}

            {/* Initializing State */}
            {cameraState === 'initializing' && (
              <div className="p-6 text-center text-white space-y-2">
                <Camera className="w-10 h-10 mx-auto text-[#F59A23]" aria-hidden="true" />
                <div className="text-base font-semibold">Mengaktifkan Kamera Perangkat...</div>
                <p className="text-sm text-[#AEC9ED]">
                  Mohon setujui permintaan izin akses kamera pada browser.
                </p>
              </div>
            )}

            {/* Error / No Camera Fallback State */}
            {cameraState === 'error' && (
              <div className="p-6 text-center text-white space-y-3 max-w-md">
                <CameraOff className="w-10 h-10 mx-auto text-[#F59A23]" aria-hidden="true" />
                <div className="text-base font-bold">Kamera Tidak Dapat Diakses</div>
                <p className="text-sm text-[#D2E4FF] leading-relaxed">{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => setRetryToken((t) => t + 1)}
                  className="min-h-[48px] px-4 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] text-[#17212B] text-base font-bold inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-5 h-5" aria-hidden="true" />
                  <span>Coba Akses Kamera Lagi</span>
                </button>
              </div>
            )}
          </div>

          {/* Scan Status Feedback Banner */}
          {banner && (
            <div
              role="status"
              className={`p-3.5 rounded-[10px] border flex items-start gap-2.5 text-base font-semibold ${
                banner.type === 'success'
                  ? 'bg-[#DDF3E6] border-[#12623A] text-[#12623A]'
                  : banner.type === 'warning'
                  ? 'bg-[#FFF1D6] border-[#714400] text-[#714400]'
                  : 'bg-[#FDE8E7] border-[#9E1B16] text-[#9E1B16]'
              }`}
            >
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <div>{banner.message}</div>
                <div className="text-sm font-medium tnum">Kode terdeteksi: {banner.code}</div>
              </div>
            </div>
          )}

          {/* Camera Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoCloseOnScan(false)}
                className={`min-h-[48px] px-3.5 rounded-[10px] border text-sm font-semibold transition-colors ${
                  !autoCloseOnScan
                    ? 'bg-[#16324F] border-[#16324F] text-white'
                    : 'bg-white border-[#AAB7C4] text-[#16324F]'
                }`}
              >
                Scan Beruntun
              </button>
              <button
                type="button"
                onClick={() => setAutoCloseOnScan(true)}
                className={`min-h-[48px] px-3.5 rounded-[10px] border text-sm font-semibold transition-colors ${
                  autoCloseOnScan
                    ? 'bg-[#16324F] border-[#16324F] text-white'
                    : 'bg-white border-[#AAB7C4] text-[#16324F]'
                }`}
              >
                Tutup Otomatis
              </button>
            </div>

            {devices.length > 1 && (
              <button
                type="button"
                onClick={handleCycleCamera}
                className="min-h-[48px] px-3.5 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] text-[#16324F] text-sm font-semibold inline-flex items-center gap-2"
              >
                <SwitchCamera className="w-4 h-4" aria-hidden="true" />
                <span>Ganti Kamera ({devices.length})</span>
              </button>
            )}
          </div>

          {/* Manual Barcode / SKU Fallback + Quick Test */}
          <div className="p-4 rounded-[10px] bg-[#F5F7FA] border border-[#AAB7C4] space-y-3">
            <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <ScanBarcode
                  className="w-5 h-5 text-[#526171] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Input manual barcode / SKU (cth: 8994011001012)..."
                  className="w-full min-h-[48px] pl-11 pr-3 rounded-[10px] bg-white border border-[#AAB7C4] text-base text-[#17212B] tnum"
                />
              </div>
              <button
                type="submit"
                className="min-h-[48px] px-4 rounded-[10px] bg-[#F59A23] hover:bg-[#E28A18] text-[#17212B] text-base font-bold whitespace-nowrap"
              >
                Deteksi SKU
              </button>
            </form>

            {sampleParts.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-[#526171]">Uji Cepat Barcode:</span>
                {sampleParts.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => {
                      lastScanRef.current = { code: '', time: 0 };
                      handleDetectedCode(part.barcode);
                    }}
                    className="min-h-[40px] px-2.5 rounded-[6px] bg-white border border-[#AAB7C4] hover:border-[#245477] text-sm font-semibold text-[#16324F] tnum"
                  >
                    {part.sku}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F5F7FA] border-t border-[#AAB7C4] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-6 rounded-[10px] bg-white border border-[#AAB7C4] hover:border-[#245477] text-[#16324F] text-base font-semibold"
          >
            Selesai Memindai
          </button>
        </div>
      </div>
    </div>
  );
}
