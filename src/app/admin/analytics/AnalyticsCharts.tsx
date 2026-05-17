// src/app/admin/analytics/AnalyticsCharts.tsx
'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line
} from 'recharts';
import { useEffect, useState } from 'react';
import { useTheme } from '@/components/ThemeProvider';

type DeptDatum = { department: string; avgProgress: number; employees: number; locked: number };
type StatusDatum = { status: string; count: number };
type TrendDatum = { period: string; avgProgress: number };
type ThrustDatum = { thrustArea: string; totalWeight: number; goalCount: number; avgProgress: number };

// Bright palette that works on both dark + light backgrounds.
const STATUS_COLOR_DARK: Record<string, string> = {
  DRAFT: '#94a3b8',
  SUBMITTED: '#fbbf24',
  RETURNED: '#f87171',
  APPROVED: '#34d399',
  LOCKED: '#60a5fa'
};
const STATUS_COLOR_LIGHT: Record<string, string> = {
  DRAFT: '#64748b',
  SUBMITTED: '#d97706',
  RETURNED: '#dc2626',
  APPROVED: '#059669',
  LOCKED: '#2563eb'
};
const THRUST_PALETTE_DARK  = ['#818cf8', '#a78bfa', '#f472b6', '#fb923c', '#2dd4bf', '#facc15', '#22d3ee', '#c084fc'];
const THRUST_PALETTE_LIGHT = ['#4f46e5', '#7c3aed', '#db2777', '#ea580c', '#0d9488', '#ca8a04', '#0891b2', '#9333ea'];

export default function AnalyticsCharts({
  completionByDept,
  statusDistribution,
  qoqTrend,
  thrustBreakdown
}: {
  completionByDept: DeptDatum[];
  statusDistribution: StatusDatum[];
  qoqTrend: TrendDatum[];
  thrustBreakdown: ThrustDatum[];
}) {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Resolve themed tokens. Reading via getComputedStyle keeps them in sync
  // with the active --css variables even if the user toggles theme.
  const [tokens, setTokens] = useState(() => ({
    grid:    isLight ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.10)',
    tick:    isLight ? '#475569'             : '#a1a1aa',
    primary: isLight ? '#4f46e5'             : '#818cf8',
    accent2: isLight ? '#7c3aed'             : '#a78bfa',
    tooltipBg: isLight ? '#ffffff' : '#14161e',
    tooltipBorder: isLight ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.14)',
    tooltipFg: isLight ? '#0f172a' : '#f4f4f5'
  }));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setTokens({
      grid:    isLight ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.10)',
      tick:    isLight ? '#475569'             : '#a1a1aa',
      primary: isLight ? '#4f46e5'             : '#818cf8',
      accent2: isLight ? '#7c3aed'             : '#a78bfa',
      tooltipBg: isLight ? '#ffffff' : '#14161e',
      tooltipBorder: isLight ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.14)',
      tooltipFg: isLight ? '#0f172a' : '#f4f4f5'
    });
  }, [isLight]);

  const statusColors = isLight ? STATUS_COLOR_LIGHT : STATUS_COLOR_DARK;
  const palette      = isLight ? THRUST_PALETTE_LIGHT : THRUST_PALETTE_DARK;

  const tooltipStyle = {
    background: tokens.tooltipBg,
    border: `1px solid ${tokens.tooltipBorder}`,
    borderRadius: 10,
    color: tokens.tooltipFg,
    fontSize: 12
  } as const;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Weighted progress by department"
          subtitle="Σ(progressScore × weightage) / Σ(weightage) per department"
        >
          {completionByDept.length === 0 ? (
            <Empty />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={completionByDept} margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={tokens.grid} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: tokens.tick }} stroke={tokens.grid} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: tokens.tick }} unit="%" stroke={tokens.grid} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value: any, name: string) =>
                    name === 'avgProgress' ? [`${value}%`, 'Weighted progress'] : [value, name]
                  }
                />
                <Legend wrapperStyle={{ color: tokens.tick, fontSize: 12 }} />
                <Bar dataKey="avgProgress" name="Weighted progress" fill={tokens.primary} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Goal sheet status distribution"
          subtitle="All sheets across all cycles by current status"
        >
          {statusDistribution.length === 0 ? (
            <Empty />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={(entry: any) => `${entry.status}: ${entry.count}`}
                  labelLine={false}
                  stroke={isLight ? '#ffffff' : '#0a0a0f'}
                  strokeWidth={2}
                >
                  {statusDistribution.map((entry, idx) => (
                    <Cell key={idx} fill={statusColors[entry.status] ?? '#64748b'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ color: tokens.tick, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <ChartCard
        title="Quarter-over-quarter progress trend"
        subtitle="Weighted average progress across the org by cycle × quarter (chronological)"
      >
        {qoqTrend.length === 0 ? (
          <Empty hint="Trend will appear after Q1 achievements are recorded." />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={qoqTrend} margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={tokens.grid} />
              <XAxis dataKey="period" tick={{ fontSize: 12, fill: tokens.tick }} stroke={tokens.grid} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: tokens.tick }} unit="%" stroke={tokens.grid} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [`${v}%`, 'Avg progress']} />
              <Legend wrapperStyle={{ color: tokens.tick, fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="avgProgress"
                name="Avg weighted progress"
                stroke={tokens.accent2}
                strokeWidth={3}
                dot={{ r: 5, fill: tokens.accent2 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <ChartCard
        title="Thrust-area portfolio"
        subtitle="How org weightage is allocated across thrust areas, and current progress in each"
      >
        {thrustBreakdown.length === 0 ? (
          <Empty />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <div className="text-xs uppercase text-fg-muted tracking-wider mb-1">Weightage allocation</div>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={thrustBreakdown}
                    dataKey="totalWeight"
                    nameKey="thrustArea"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label={(entry: any) => entry.thrustArea}
                    labelLine={false}
                    stroke={isLight ? '#ffffff' : '#0a0a0f'}
                    strokeWidth={2}
                  >
                    {thrustBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={palette[idx % palette.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [v, 'Total weightage']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div>
              <div className="text-xs uppercase text-fg-muted tracking-wider mb-1">Avg progress by thrust area</div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={thrustBreakdown} layout="vertical" margin={{ top: 5, right: 16, bottom: 5, left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={tokens.grid} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: tokens.tick }} unit="%" stroke={tokens.grid} />
                  <YAxis type="category" dataKey="thrustArea" tick={{ fontSize: 11, fill: tokens.tick }} width={80} stroke={tokens.grid} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [`${v}%`, 'Weighted progress']} />
                  <Bar dataKey="avgProgress" radius={[0, 6, 6, 0]}>
                    {thrustBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={palette[idx % palette.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="mb-3">
        <h3 className="font-semibold text-fg">{title}</h3>
        {subtitle && <p className="text-xs text-fg-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function Empty({ hint }: { hint?: string }) {
  return (
    <div className="h-[260px] grid place-items-center text-sm text-fg-muted">
      <div className="text-center">
        <div>No data yet.</div>
        {hint && <div className="text-xs mt-1">{hint}</div>}
      </div>
    </div>
  );
}