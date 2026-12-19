import type { PartIllustrationKind } from '../types/retail';

interface PartIllustrationProps {
  kind: PartIllustrationKind;
  className?: string;
}

export function PartIllustration({ kind, className = 'w-20 h-20' }: PartIllustrationProps) {
  const strokeMain = '#16324F';
  const strokeSub = '#526171';
  const fillMetal = '#E3EFFF';
  const accent = '#F59A23';

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {kind === 'chain' && (
        <g strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="34" width="22" height="12" rx="6" fill={fillMetal} stroke={strokeMain} />
          <rect x="30" y="34" width="22" height="12" rx="6" fill="#FFFFFF" stroke={strokeMain} />
          <rect x="46" y="34" width="22" height="12" rx="6" fill={fillMetal} stroke={strokeMain} />
          <rect x="62" y="34" width="20" height="12" rx="6" fill="#FFFFFF" stroke={strokeMain} />
          <rect x="22" y="48" width="22" height="12" rx="6" fill="#FFFFFF" stroke={strokeMain} />
          <rect x="38" y="48" width="22" height="12" rx="6" fill={fillMetal} stroke={strokeMain} />
          <rect x="54" y="48" width="22" height="12" rx="6" fill="#FFFFFF" stroke={strokeMain} />
          <circle cx="20" cy="40" r="2.2" fill={accent} />
          <circle cx="36" cy="40" r="2.2" fill={strokeMain} />
          <circle cx="52" cy="40" r="2.2" fill={strokeMain} />
          <circle cx="68" cy="40" r="2.2" fill={accent} />
          <circle cx="28" cy="54" r="2.2" fill={strokeMain} />
          <circle cx="44" cy="54" r="2.2" fill={strokeMain} />
          <circle cx="60" cy="54" r="2.2" fill={strokeMain} />
        </g>
      )}

      {kind === 'cassette' && (
        <g strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="48" r="32" fill={fillMetal} stroke={strokeMain} strokeDasharray="5 4" />
          <circle cx="48" cy="48" r="24" fill="#FFFFFF" stroke={strokeMain} strokeDasharray="4 3" />
          <circle cx="48" cy="48" r="16" fill={fillMetal} stroke={strokeMain} />
          <circle cx="48" cy="48" r="9" fill="#FFFFFF" stroke={strokeMain} />
          <circle cx="48" cy="48" r="4.5" fill={accent} stroke={strokeMain} />
          <path d="M48 24V30M48 66V72M24 48H30M66 48H72" stroke={strokeSub} />
        </g>
      )}

      {kind === 'derailleur' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 22H52L60 36L42 48L30 22Z" fill={fillMetal} stroke={strokeMain} />
          <path d="M42 48L58 54L64 74L48 76L42 48Z" fill="#FFFFFF" stroke={strokeMain} />
          <circle cx="54" cy="56" r="6" fill={fillMetal} stroke={strokeMain} />
          <circle cx="56" cy="70" r="6" fill={fillMetal} stroke={strokeMain} />
          <circle cx="38" cy="28" r="3" fill={accent} stroke={strokeMain} />
          <path d="M22 24H30" stroke={strokeSub} />
        </g>
      )}

      {kind === 'bottom-bracket' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="24" y="34" width="48" height="28" rx="4" fill={fillMetal} stroke={strokeMain} />
          <rect x="16" y="30" width="12" height="36" rx="3" fill="#FFFFFF" stroke={strokeMain} />
          <rect x="68" y="30" width="12" height="36" rx="3" fill="#FFFFFF" stroke={strokeMain} />
          <circle cx="48" cy="48" r="9" fill="#FFFFFF" stroke={strokeMain} />
          <circle cx="48" cy="48" r="4" fill={accent} />
          <path d="M32 38V58M64 38V58" stroke={strokeSub} />
        </g>
      )}

      {kind === 'brake-pad' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="28" width="24" height="38" rx="4" fill={fillMetal} stroke={strokeMain} />
          <rect x="24" y="38" width="16" height="22" rx="2" fill={strokeMain} />
          <rect x="52" y="28" width="24" height="38" rx="4" fill={fillMetal} stroke={strokeMain} />
          <rect x="56" y="38" width="16" height="22" rx="2" fill={strokeMain} />
          <circle cx="32" cy="23" r="3.5" fill={accent} stroke={strokeMain} />
          <circle cx="64" cy="23" r="3.5" fill={accent} stroke={strokeMain} />
          <path d="M44 68H52" stroke={strokeSub} />
        </g>
      )}

      {kind === 'disc-rotor' && (
        <g strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="48" r="33" fill={fillMetal} stroke={strokeMain} />
          <circle cx="48" cy="48" r="24" fill="#FFFFFF" stroke={strokeMain} />
          <circle cx="48" cy="48" r="10" fill={fillMetal} stroke={strokeMain} />
          <path d="M48 18L56 36M78 48L60 56M48 78L40 60M18 48L36 40" stroke={strokeMain} />
          <circle cx="48" cy="33" r="2" fill={accent} />
          <circle cx="63" cy="48" r="2" fill={accent} />
          <circle cx="48" cy="63" r="2" fill={accent} />
          <circle cx="33" cy="48" r="2" fill={accent} />
        </g>
      )}

      {kind === 'hydraulic-lever' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="22" y="24" width="32" height="16" rx="4" fill={fillMetal} stroke={strokeMain} />
          <path d="M54 30C66 30 74 34 78 44L70 46C65 39 58 37 46 37" fill="#FFFFFF" stroke={strokeMain} />
          <circle cx="32" cy="32" r="5" fill="#FFFFFF" stroke={strokeMain} />
          <path d="M26 40V58C26 66 32 70 42 70H68" stroke={strokeMain} />
          <rect x="64" y="60" width="14" height="16" rx="3" fill={accent} stroke={strokeMain} />
        </g>
      )}

      {kind === 'tire' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="48" r="33" fill={strokeMain} />
          <circle cx="48" cy="48" r="24" fill={fillMetal} stroke={strokeMain} />
          <circle cx="48" cy="48" r="18" fill="#FFFFFF" stroke={strokeMain} />
          <circle cx="48" cy="48" r="5" fill={accent} stroke={strokeMain} />
          <path d="M48 13V17M48 79V83M13 48H17M79 48H83M23 23L26 26M70 70L73 73M73 23L70 26M26 70L23 73" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      )}

      {kind === 'inner-tube' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="50" r="28" fill="none" stroke={strokeMain} strokeWidth="9" />
          <circle cx="48" cy="50" r="28" fill="none" stroke={fillMetal} strokeWidth="4" />
          <rect x="45" y="14" width="6" height="12" rx="1.5" fill={accent} stroke={strokeMain} strokeWidth="1.8" />
          <path d="M46 14H50" stroke={strokeMain} />
        </g>
      )}

      {kind === 'rim' && (
        <g strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="48" r="32" fill="none" stroke={strokeMain} strokeWidth="5" />
          <circle cx="48" cy="48" r="28" fill="none" stroke={fillMetal} strokeWidth="2" />
          <circle cx="48" cy="48" r="6" fill={accent} stroke={strokeMain} />
          <path d="M48 20V42M48 54V76M20 48H42M54 48H76M28 28L43 43M53 53L68 68M68 28L53 43M43 53L28 68" stroke={strokeSub} strokeWidth="1.5" />
        </g>
      )}

      {kind === 'saddle' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M16 44C16 38 24 36 36 38C48 40 62 32 74 34C80 35 82 40 78 44C72 48 58 49 44 48C30 47 16 50 16 44Z"
            fill={strokeMain}
            stroke={strokeMain}
          />
          <path d="M30 48L24 62H68L60 48" fill="none" stroke={strokeSub} />
          <rect x="38" y="58" width="20" height="6" rx="2" fill={accent} stroke={strokeMain} />
        </g>
      )}

      {kind === 'grip' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="28" width="60" height="14" rx="4" fill={strokeMain} stroke={strokeMain} />
          <rect x="68" y="26" width="10" height="18" rx="2" fill={accent} stroke={strokeMain} />
          <rect x="14" y="54" width="60" height="14" rx="4" fill={strokeMain} stroke={strokeMain} />
          <rect x="68" y="52" width="10" height="18" rx="2" fill={accent} stroke={strokeMain} />
          <path d="M24 32V38M32 32V38M40 32V38M48 32V38M56 32V38" stroke={fillMetal} strokeWidth="1.8" />
          <path d="M24 58V64M32 58V64M40 58V64M48 58V64M56 58V64" stroke={fillMetal} strokeWidth="1.8" />
        </g>
      )}

      {kind === 'pedal' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="26" y="34" width="48" height="28" rx="5" fill={fillMetal} stroke={strokeMain} />
          <rect x="12" y="44" width="14" height="8" rx="2" fill={accent} stroke={strokeMain} />
          <rect x="34" y="40" width="32" height="16" rx="2" fill="#FFFFFF" stroke={strokeMain} />
          <path d="M32 30V34M50 30V34M68 30V34M32 62V66M50 62V66M68 62V66" stroke={strokeMain} />
        </g>
      )}

      {kind === 'headlight' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="34" width="44" height="24" rx="6" fill={strokeMain} stroke={strokeMain} />
          <rect x="58" y="36" width="10" height="20" rx="3" fill={accent} stroke={strokeMain} />
          <path d="M72 34L84 28M72 46H86M72 58L84 64" stroke={accent} />
          <rect x="34" y="58" width="16" height="10" rx="2" fill={fillMetal} stroke={strokeMain} />
        </g>
      )}

      {kind === 'bottle-cage' && (
        <g strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 22H62V68C62 72 58 76 54 76H42C38 76 34 72 34 68V22Z" fill={fillMetal} stroke={strokeMain} />
          <path d="M34 40H62" stroke={accent} strokeWidth="3" />
        </g>
      )}

      {kind === 'pump' && (
        <g strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="44" y="24" width="8" height="48" rx="2" fill={fillMetal} stroke={strokeMain} />
          <path d="M30 22H66" stroke={strokeMain} strokeWidth="4" />
          <path d="M34 74H62" stroke={strokeMain} strokeWidth="4" />
          <circle cx="62" cy="64" r="8" fill="#FFFFFF" stroke={strokeMain} />
          <path d="M62 64L66 60" stroke={accent} />
          <path d="M44 68C32 68 24 58 24 44" stroke={strokeSub} />
        </g>
      )}
    </svg>
  );
}
