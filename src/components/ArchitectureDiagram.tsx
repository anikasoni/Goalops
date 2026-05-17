// src/app/admin/architecture/ArchitectureDiagram.tsx
'use client';
import { useTheme } from '@/components/ThemeProvider';

export default function ArchitectureDiagram() {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Tier palettes — soft tinted backgrounds with matching borders + a dark text color when on light bg,
  // bright text color when on dark bg.
  const tiers = isLight
    ? {
        client:  { bg: '#eff6ff', border: '#bfdbfe', boxBg: '#ffffff', boxBorder: '#93c5fd', heading: '#1e3a8a', text: '#1e3a8a', sub: '#1d4ed8' },
        edge:    { bg: '#f0fdf4', border: '#bbf7d0', boxBg: '#ffffff', boxBorder: '#86efac', heading: '#14532d', text: '#14532d', sub: '#166534' },
        data:    { bg: '#fef3c7', border: '#fde68a', boxBg: '#ffffff', boxBorder: '#fbbf24', heading: '#78350f', text: '#78350f', sub: '#92400e' },
        ident:   { bg: '#ede9fe', border: '#c4b5fd', boxBg: '#ffffff', boxBorder: '#a78bfa', heading: '#4c1d95', text: '#4c1d95' },
        arrow:   '#475569'
      }
    : {
        client:  { bg: 'rgba(59,130,246,0.10)', border: 'rgba(59,130,246,0.35)', boxBg: 'rgba(15,23,42,0.45)', boxBorder: 'rgba(96,165,250,0.55)', heading: '#bfdbfe', text: '#dbeafe', sub: '#93c5fd' },
        edge:    { bg: 'rgba(16,185,129,0.10)', border: 'rgba(16,185,129,0.32)', boxBg: 'rgba(15,23,42,0.45)', boxBorder: 'rgba(52,211,153,0.55)', heading: '#bbf7d0', text: '#d1fae5', sub: '#6ee7b7' },
        data:    { bg: 'rgba(245,158,11,0.10)', border: 'rgba(245,158,11,0.32)', boxBg: 'rgba(15,23,42,0.45)', boxBorder: 'rgba(251,191,36,0.55)', heading: '#fed7aa', text: '#fef3c7', sub: '#fcd34d' },
        ident:   { bg: 'rgba(168,85,247,0.10)', border: 'rgba(168,85,247,0.32)', boxBg: 'rgba(15,23,42,0.45)', boxBorder: 'rgba(196,181,253,0.55)', heading: '#ddd6fe', text: '#e9d5ff' },
        arrow:   '#94a3b8'
      };

  return (
    <div className="overflow-x-auto">
      <svg viewBox="0 0 980 460" className="w-full max-w-[980px] h-auto">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={tiers.arrow} />
          </marker>
        </defs>

        {/* Client tier */}
        <g>
          <rect x="20" y="20" width="940" height="80" rx="12" fill={tiers.client.bg} stroke={tiers.client.border} />
          <text x="40" y="42" fontSize="13" fontWeight="700" fill={tiers.client.heading}>Client tier</text>
          <rect x="50"  y="55" width="140" height="34" rx="6" fill={tiers.client.boxBg} stroke={tiers.client.boxBorder} />
          <text x="120" y="76" textAnchor="middle" fontSize="12" fill={tiers.client.text}>Browser (Next.js)</text>
          <rect x="210" y="55" width="160" height="34" rx="6" fill={tiers.client.boxBg} stroke={tiers.client.boxBorder} />
          <text x="290" y="76" textAnchor="middle" fontSize="12" fill={tiers.client.text}>Teams adaptive cards</text>
          <rect x="390" y="55" width="120" height="34" rx="6" fill={tiers.client.boxBg} stroke={tiers.client.boxBorder} />
          <text x="450" y="76" textAnchor="middle" fontSize="12" fill={tiers.client.text}>Mobile (PWA)</text>
          <rect x="530" y="55" width="160" height="34" rx="6" fill={tiers.client.boxBg} stroke={tiers.client.boxBorder} />
          <text x="610" y="76" textAnchor="middle" fontSize="12" fill={tiers.client.text}>Outlook email digest</text>
        </g>

        {/* Edge / app tier */}
        <g>
          <rect x="20" y="130" width="940" height="120" rx="12" fill={tiers.edge.bg} stroke={tiers.edge.border} />
          <text x="40" y="152" fontSize="13" fontWeight="700" fill={tiers.edge.heading}>Edge + App tier (Vercel)</text>

          <rect x="50"  y="170" width="180" height="60" rx="6" fill={tiers.edge.boxBg} stroke={tiers.edge.boxBorder} />
          <text x="140" y="195" textAnchor="middle" fontSize="12" fontWeight="600" fill={tiers.edge.text}>Next.js App Router</text>
          <text x="140" y="212" textAnchor="middle" fontSize="10" fill={tiers.edge.sub}>RSC + Server Actions</text>

          <rect x="250" y="170" width="180" height="60" rx="6" fill={tiers.edge.boxBg} stroke={tiers.edge.boxBorder} />
          <text x="340" y="195" textAnchor="middle" fontSize="12" fontWeight="600" fill={tiers.edge.text}>API routes</text>
          <text x="340" y="212" textAnchor="middle" fontSize="10" fill={tiers.edge.sub}>JWT auth · Zod validation</text>

          <rect x="450" y="170" width="180" height="60" rx="6" fill={tiers.edge.boxBg} stroke={tiers.edge.boxBorder} />
          <text x="540" y="195" textAnchor="middle" fontSize="12" fontWeight="600" fill={tiers.edge.text}>Edge middleware</text>
          <text x="540" y="212" textAnchor="middle" fontSize="10" fill={tiers.edge.sub}>Role guards · rate limit</text>

          <rect x="650" y="170" width="280" height="60" rx="6" fill={tiers.edge.boxBg} stroke={tiers.edge.boxBorder} />
          <text x="790" y="195" textAnchor="middle" fontSize="12" fontWeight="600" fill={tiers.edge.text}>Vercel Cron · daily 02:00 IST</text>
          <text x="790" y="212" textAnchor="middle" fontSize="10" fill={tiers.edge.sub}>/api/admin/escalations/scan</text>
        </g>

        {/* Data tier */}
        <g>
          <rect x="20" y="280" width="940" height="100" rx="12" fill={tiers.data.bg} stroke={tiers.data.border} />
          <text x="40" y="302" fontSize="13" fontWeight="700" fill={tiers.data.heading}>Data tier</text>

          <rect x="50"  y="318" width="220" height="52" rx="6" fill={tiers.data.boxBg} stroke={tiers.data.boxBorder} />
          <text x="160" y="340" textAnchor="middle" fontSize="12" fontWeight="600" fill={tiers.data.text}>Neon Postgres (serverless)</text>
          <text x="160" y="356" textAnchor="middle" fontSize="10" fill={tiers.data.sub}>scales-to-zero · branching</text>

          <rect x="290" y="318" width="220" height="52" rx="6" fill={tiers.data.boxBg} stroke={tiers.data.boxBorder} />
          <text x="400" y="340" textAnchor="middle" fontSize="12" fontWeight="600" fill={tiers.data.text}>Prisma ORM</text>
          <text x="400" y="356" textAnchor="middle" fontSize="10" fill={tiers.data.sub}>type-safe · connection pooling</text>

          <rect x="530" y="318" width="220" height="52" rx="6" fill={tiers.data.boxBg} stroke={tiers.data.boxBorder} />
          <text x="640" y="340" textAnchor="middle" fontSize="12" fontWeight="600" fill={tiers.data.text}>Upstash Redis (optional)</text>
          <text x="640" y="356" textAnchor="middle" fontSize="10" fill={tiers.data.sub}>session cache · idempotency</text>

          <rect x="770" y="318" width="170" height="52" rx="6" fill={tiers.data.boxBg} stroke={tiers.data.boxBorder} />
          <text x="855" y="340" textAnchor="middle" fontSize="12" fontWeight="600" fill={tiers.data.text}>Object store (S3/R2)</text>
          <text x="855" y="356" textAnchor="middle" fontSize="10" fill={tiers.data.sub}>audit-trail archive</text>
        </g>

        {/* External integrations */}
        <g>
          <rect x="20" y="400" width="940" height="40" rx="12" fill={tiers.ident.bg} stroke={tiers.ident.border} />
          <text x="40" y="425" fontSize="13" fontWeight="700" fill={tiers.ident.heading}>Identity &amp; messaging</text>
          <rect x="200" y="408" width="170" height="24" rx="4" fill={tiers.ident.boxBg} stroke={tiers.ident.boxBorder} />
          <text x="285" y="425" textAnchor="middle" fontSize="11" fill={tiers.ident.text}>Microsoft Entra ID (OIDC)</text>
          <rect x="380" y="408" width="160" height="24" rx="4" fill={tiers.ident.boxBg} stroke={tiers.ident.boxBorder} />
          <text x="460" y="425" textAnchor="middle" fontSize="11" fill={tiers.ident.text}>Microsoft Graph (Teams)</text>
          <rect x="550" y="408" width="150" height="24" rx="4" fill={tiers.ident.boxBg} stroke={tiers.ident.boxBorder} />
          <text x="625" y="425" textAnchor="middle" fontSize="11" fill={tiers.ident.text}>SMTP / SES (email)</text>
        </g>

        {/* Arrows */}
        <line x1="120" y1="90" x2="140" y2="170" stroke={tiers.arrow} strokeWidth="1.5" markerEnd="url(#arrow)" />
        <line x1="290" y1="90" x2="340" y2="170" stroke={tiers.arrow} strokeWidth="1.5" markerEnd="url(#arrow)" />
        <line x1="450" y1="90" x2="540" y2="170" stroke={tiers.arrow} strokeWidth="1.5" markerEnd="url(#arrow)" />
        <line x1="610" y1="90" x2="790" y2="170" stroke={tiers.arrow} strokeWidth="1.5" markerEnd="url(#arrow)" />

        <line x1="140" y1="230" x2="160" y2="318" stroke={tiers.arrow} strokeWidth="1.5" markerEnd="url(#arrow)" />
        <line x1="340" y1="230" x2="400" y2="318" stroke={tiers.arrow} strokeWidth="1.5" markerEnd="url(#arrow)" />
        <line x1="540" y1="230" x2="640" y2="318" stroke={tiers.arrow} strokeWidth="1.5" markerEnd="url(#arrow)" />
        <line x1="790" y1="230" x2="855" y2="318" stroke={tiers.arrow} strokeWidth="1.5" markerEnd="url(#arrow)" />

        <line x1="540" y1="230" x2="285" y2="408" stroke={tiers.arrow} strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#arrow)" />
        <line x1="790" y1="230" x2="460" y2="408" stroke={tiers.arrow} strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#arrow)" />
        <line x1="790" y1="230" x2="625" y2="408" stroke={tiers.arrow} strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#arrow)" />
      </svg>
    </div>
  );
}