import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import { StatusText } from './StatusText';
import { AgnesMascot } from './agnes';
import { BB_EASE, DotMatrixSurface } from './ui/MotionPrimitives';
import { useTheme } from '../hooks/useTheme';
import type {
  AgnesCaseRecord,
  AttendanceRecord,
  DisputeRecord,
  PaymentEvent,
  PaymentRecord,
  ProjectRecord,
  SiteAssignment,
  WorkRecord,
} from '../types';

/* -------------------------------------------------------------------------- */
/* 1. Attendance & Verification Trend Bar Chart (Glassmorphism)               */
/* -------------------------------------------------------------------------- */

interface AttendanceTrendChartProps {
  attendance: AttendanceRecord[];
  title?: string;
  subtitle?: string;
}

export function AttendanceTrendChart({
  attendance,
  title = 'Attendance & Verification Trend',
  subtitle = 'Daily shifts broken down by OTP/Builder verification status',
}: AttendanceTrendChartProps) {
  const { theme } = useTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const byDate = new Map<
      string,
      { dateKey: string; verified: number; marked: number; flagged: number; wages: number }
    >();

    const today = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate(),
      ).padStart(2, '0')}`;
      byDate.set(key, { dateKey: key, verified: 0, marked: 0, flagged: 0, wages: 0 });
    }

    for (const rec of attendance) {
      const existing = byDate.get(rec.dateKey) || {
        dateKey: rec.dateKey,
        verified: 0,
        marked: 0,
        flagged: 0,
        wages: 0,
      };
      if (rec.status === 'Flagged') {
        existing.flagged += 1;
      } else if (rec.status === 'Verified' || rec.status === 'OTP Confirmed' || rec.otpVerified) {
        existing.verified += 1;
      } else {
        existing.marked += 1;
      }
      existing.wages += rec.wageEarnedInr || 0;
      byDate.set(rec.dateKey, existing);
    }

    return Array.from(byDate.values())
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      .slice(-7);
  }, [attendance]);

  const maxTotal = Math.max(
    1,
    ...series.map((d) => d.verified + d.marked + d.flagged),
  );

  const activeBar = hoveredIdx !== null ? series[hoveredIdx] : null;
  const totalShifts = attendance.length;
  const verifiedTotal = attendance.filter(
    (a) => a.status === 'Verified' || a.status === 'OTP Confirmed' || a.otpVerified,
  ).length;
  const verificationRate =
    totalShifts > 0 ? Math.round((verifiedTotal / totalShifts) * 100) : 0;

  return (
    <DotMatrixSurface
      theme={theme}
      accent="emerald"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="flex flex-col justify-between gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">{title}</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
          </div>
          <div className="text-right">
            <div className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
              {verificationRate}%
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Verified rate</div>
          </div>
        </div>

        {/* Hover Detail Line (Zero layout shift) */}
        <div className="h-5 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-white/[0.08] pb-2">
          {activeBar ? (
            <>
              <span className="font-mono text-zinc-900 dark:text-zinc-100">{activeBar.dateKey}</span>
              <span className="font-mono tabular-nums text-zinc-700 dark:text-zinc-200">
                {activeBar.verified} verified · {activeBar.marked} unverified · {activeBar.flagged}{' '}
                flagged · ₹{activeBar.wages.toLocaleString('en-IN')}
              </span>
            </>
          ) : (
            <>
              <span className="text-zinc-500">Last 7 active days</span>
              <span className="flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-emerald-500 dark:bg-emerald-400" />
                  Verified
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-zinc-400" />
                  Marked
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-rose-500" />
                  Flagged
                </span>
              </span>
            </>
          )}
        </div>

        {attendance.length === 0 ? (
          <div className="h-36 flex items-center justify-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-300 dark:border-white/[0.12] rounded-xl bg-zinc-50 dark:bg-white/[0.015]">
            Record daily shifts to view verification trends across dates.
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-2.5 items-end h-40 pt-2">
            {series.map((item, idx) => {
              const total = item.verified + item.marked + item.flagged;
              const totalPct = total > 0 ? Math.max(12, Math.round((total / maxTotal) * 100)) : 4;
              const verPct = total > 0 ? (item.verified / total) * 100 : 0;
              const markPct = total > 0 ? (item.marked / total) * 100 : 0;
              const flagPct = total > 0 ? (item.flagged / total) * 100 : 0;
              const shortDate = item.dateKey.slice(5);

              return (
                <div
                  key={item.dateKey}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex flex-col items-center gap-2 h-full justify-end group cursor-default"
                >
                  <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors tabular-nums">
                    {total > 0 ? total : '–'}
                  </div>
                  <div className="w-full max-w-[32px] h-28 bg-[#F5F5F4] dark:bg-white/[0.04] rounded-md flex flex-col justify-end overflow-hidden border border-[#E7E5E4] dark:border-white/[0.08] transition-colors">
                    {total > 0 ? (
                      <motion.div
                        initial={{ height: 0 }}
                        whileInView={{ height: `${totalPct}%` }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.35, delay: idx * 0.03, ease: BB_EASE }}
                        className="w-full flex flex-col justify-end"
                      >
                        {flagPct > 0 && (
                          <div style={{ height: `${flagPct}%` }} className="w-full bg-[#B91C1C] dark:bg-red-500" />
                        )}
                        {markPct > 0 && (
                          <div style={{ height: `${markPct}%` }} className="w-full bg-zinc-400 dark:bg-zinc-500" />
                        )}
                        {verPct > 0 && (
                          <div
                            style={{ height: `${verPct}%` }}
                            className="w-full bg-[#15803D] dark:bg-emerald-500"
                          />
                        )}
                      </motion.div>
                    ) : (
                      <div className="w-full h-1 bg-[#E7E5E4] dark:bg-white/[0.08]" />
                    )}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500 tabular-nums">{shortDate}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Workforce Distribution Horizontal Bar Chart (Glassmorphism)             */
/* -------------------------------------------------------------------------- */

export interface WorkforceSlice {
  id: string;
  label: string;
  sublabel: string;
  count: number;
  dailyRunRateInr: number;
}

interface WorkforceDistributionChartProps {
  title: string;
  subtitle: string;
  slices: WorkforceSlice[];
  emptyText: string;
  onSelectSlice?: (id: string) => void;
}

export function WorkforceDistributionChart({
  title,
  subtitle,
  slices,
  emptyText,
  onSelectSlice,
}: WorkforceDistributionChartProps) {
  const { theme } = useTheme();
  const maxCount = Math.max(1, ...slices.map((s) => s.count));
  const totalHeadcount = slices.reduce((sum, s) => sum + s.count, 0);

  return (
    <DotMatrixSurface
      theme={theme}
      accent="crimson"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">{title}</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
          </div>
          <div className="text-right">
            <div className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
              {totalHeadcount}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Total assigned</div>
          </div>
        </div>

        {slices.length === 0 ? (
          <div className="py-10 text-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-300 dark:border-white/[0.12] rounded-xl bg-zinc-50 dark:bg-white/[0.015]">
            {emptyText}
          </div>
        ) : (
          <div className="space-y-3.5 pt-1">
            {slices.slice(0, 6).map((slice, idx) => {
              const widthPct = Math.max(8, Math.round((slice.count / maxCount) * 100));
              const Wrapper = onSelectSlice ? 'button' : 'div';
              return (
                <Wrapper
                  key={slice.id}
                  {...(onSelectSlice
                    ? {
                        type: 'button' as const,
                        onClick: () => onSelectSlice(slice.id),
                      }
                    : {})}
                  className={`w-full text-left space-y-1.5 group ${
                    onSelectSlice ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-medium text-[#171717] dark:text-zinc-100 group-hover:text-[#EA580C] dark:group-hover:text-red-400 transition-colors truncate block">
                        {slice.label}
                      </span>
                      <span className="text-[11px] text-[#737373] dark:text-zinc-400 truncate block">
                        {slice.sublabel}
                      </span>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-[#171717] dark:text-white font-semibold">
                        {slice.count} {slice.count === 1 ? 'worker' : 'workers'}
                      </div>
                      <div className="text-[11px] text-[#737373] dark:text-zinc-400">
                        ₹{slice.dailyRunRateInr.toLocaleString('en-IN')}/day
                      </div>
                    </div>
                  </div>
                  <div className="h-1.5 bg-[#F5F5F4] dark:bg-white/[0.06] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${widthPct}%` }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.4, delay: idx * 0.03, ease: BB_EASE }}
                      className="h-full bg-[#EA580C] dark:bg-gradient-to-r dark:from-red-700 dark:via-red-500 dark:to-rose-400 rounded-full"
                    />
                  </div>
                </Wrapper>
              );
            })}
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Wage Expenditure & Settlement Summary Ring (Glassmorphism)              */
/* -------------------------------------------------------------------------- */

interface WageExpenditureSummaryProps {
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  totalBudgetInr?: number;
  title?: string;
}

export function WageExpenditureSummary({
  attendance,
  payments,
  totalBudgetInr,
  title = 'Wage Expenditure & Settlement',
}: WageExpenditureSummaryProps) {
  const { theme, isDark } = useTheme();
  const stats = useMemo(() => {
    const accrued = attendance.reduce((s, a) => s + (a.wageEarnedInr || 0), 0);
    const successful = payments
      .filter((p) => p.status === 'Successful')
      .reduce((s, p) => s + (p.amountInr || 0), 0);
    const inFlight = payments
      .filter((p) => p.status === 'Created' || p.status === 'Pending' || p.status === 'Processing')
      .reduce((s, p) => s + (p.amountInr || 0), 0);
    const reviewOrFailed = payments
      .filter((p) => p.status === 'Failed' || p.status === 'Under Review')
      .reduce((s, p) => s + (p.amountInr || 0), 0);
    const unpaidGap = Math.max(0, accrued - successful);
    const denominator = Math.max(1, accrued, successful + inFlight);
    const settledPct = Math.min(100, Math.round((successful / denominator) * 100));
    return { accrued, successful, inFlight, reviewOrFailed, unpaidGap, settledPct };
  }, [attendance, payments]);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (stats.settledPct / 100) * circumference;

  return (
    <DotMatrixSurface
      theme={theme}
      accent="emerald"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">{title}</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Verified Razorpay disbursements vs accrued shift payroll
            </p>
          </div>
          <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        </div>

        <div className="flex items-center gap-6">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.09)'}
                strokeWidth="8"
              />
              <motion.circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke={
                  stats.settledPct >= 75
                    ? '#10B981'
                    : stats.settledPct > 0
                      ? '#F59E0B'
                      : '#EF4444'
                }
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                whileInView={{ strokeDashoffset: strokeOffset }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.85, ease: BB_EASE }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
                {stats.settledPct}%
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">Settled</span>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-2 gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="text-zinc-500 dark:text-zinc-400">Verified Paid</div>
              <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                ₹{stats.successful.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="text-zinc-500 dark:text-zinc-400">Accrued Shifts</div>
              <div className="font-mono text-sm font-bold text-zinc-900 dark:text-white tabular-nums">
                ₹{stats.accrued.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="text-zinc-500 dark:text-zinc-400">Pending / Unpaid</div>
              <div className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                ₹{Math.max(stats.inFlight, stats.unpaidGap).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="text-zinc-500 dark:text-zinc-400">Flagged / Failed</div>
              <div className="font-mono text-sm font-semibold text-red-600 dark:text-red-400 tabular-nums">
                ₹{stats.reviewOrFailed.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>

        {typeof totalBudgetInr === 'number' && totalBudgetInr > 0 && (
          <div className="pt-3 border-t border-zinc-200 dark:border-white/[0.08] flex items-center justify-between text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">Combined Project Budget Allocation</span>
            <span className="font-mono text-zinc-900 dark:text-zinc-100 font-medium tabular-nums">
              ₹{totalBudgetInr.toLocaleString('en-IN')}
            </span>
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Real Chronological Site Activity Timeline (Glassmorphism)               */
/* -------------------------------------------------------------------------- */

export interface ActivityEventItem {
  id: string;
  kind: 'attendance' | 'work' | 'payment' | 'dispute';
  title: string;
  detail: string;
  status: string;
  timestampMs: number;
  targetTab: string;
}

interface SiteActivityTimelineProps {
  attendance: AttendanceRecord[];
  workRecords: WorkRecord[];
  payments: PaymentRecord[];
  paymentEvents: PaymentEvent[];
  disputes: DisputeRecord[];
  onNavigateTab: (tab: string) => void;
}

export function SiteActivityTimeline({
  attendance,
  workRecords,
  payments,
  paymentEvents,
  disputes,
  onNavigateTab,
}: SiteActivityTimelineProps) {
  const { theme } = useTheme();
  const events = useMemo(() => {
    const list: ActivityEventItem[] = [];

    for (const a of attendance.slice(0, 8)) {
      list.push({
        id: `att-${a.id}`,
        kind: 'attendance',
        title: `${a.workerName} · ${a.shiftType} (${a.dateKey})`,
        detail: `${a.projectName} · ₹${a.wageEarnedInr.toLocaleString('en-IN')} · ${a.evidenceSource}`,
        status: a.status,
        timestampMs: a.updatedAt?.toMillis() || a.createdAt?.toMillis() || 0,
        targetTab: 'attendance',
      });
    }

    for (const w of workRecords.slice(0, 6)) {
      list.push({
        id: `wrk-${w.id}`,
        kind: 'work',
        title: w.taskTitle,
        detail: `${w.workerName} · ${w.projectName} · ₹${w.agreedWageInr.toLocaleString('en-IN')}`,
        status: w.builderReviewStatus,
        timestampMs: w.updatedAt?.toMillis() || w.createdAt?.toMillis() || 0,
        targetTab: 'audit',
      });
    }

    for (const ev of paymentEvents.slice(0, 6)) {
      list.push({
        id: `pevt-${ev.id}`,
        kind: 'payment',
        title: ev.eventType.replace(/_/g, ' '),
        detail: ev.details,
        status: ev.statusAfter,
        timestampMs: ev.createdAt?.toMillis() || 0,
        targetTab: 'payments',
      });
    }

    if (paymentEvents.length === 0) {
      for (const p of payments.slice(0, 5)) {
        list.push({
          id: `pay-${p.id}`,
          kind: 'payment',
          title: `Wage Payout · ${p.workerName}`,
          detail: `${p.projectName} · ₹${p.amountInr.toLocaleString('en-IN')} · ${p.internalPaymentId}`,
          status: p.status,
          timestampMs: p.updatedAt?.toMillis() || p.createdAt?.toMillis() || 0,
          targetTab: 'payments',
        });
      }
    }

    for (const d of disputes.slice(0, 5)) {
      list.push({
        id: `disp-${d.id}`,
        kind: 'dispute',
        title: `Dispute: ${d.title}`,
        detail: `${d.raisedByName} · ${d.category} · ₹${d.disputedAmountInr.toLocaleString('en-IN')}`,
        status: d.status,
        timestampMs: d.updatedAt?.toMillis() || d.createdAt?.toMillis() || 0,
        targetTab: 'disputes',
      });
    }

    return list.sort((a, b) => b.timestampMs - a.timestampMs).slice(0, 8);
  }, [attendance, workRecords, payments, paymentEvents, disputes]);

  const iconFor = (kind: ActivityEventItem['kind']) => {
    switch (kind) {
      case 'attendance':
        return CalendarCheck;
      case 'work':
        return FileCheck2;
      case 'payment':
        return CreditCard;
      case 'dispute':
        return AlertTriangle;
    }
  };

  return (
    <DotMatrixSurface
      theme={theme}
      accent="neutral"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">Recent Site Activity</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Live chronological ledger across shifts, work proofs, payouts, and disputes
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {events.length} events
          </span>
        </div>

        {events.length === 0 ? (
          <div className="py-10 text-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-300 dark:border-white/[0.12] rounded-xl bg-zinc-50 dark:bg-white/[0.015]">
            No site events recorded yet. Attendance, work logs, and wage payouts will stream here.
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-white/[0.07]">
            {events.map((ev) => {
              const Icon = iconFor(ev.kind);
              const timeLabel =
                ev.timestampMs > 0
                  ? new Date(ev.timestampMs).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '';

              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onNavigateTab(ev.targetTab)}
                  className="w-full py-3 flex items-start justify-between gap-3 text-left hover:bg-zinc-100/80 dark:hover:bg-white/[0.04] -mx-2 px-2 rounded-xl transition-colors group cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-[#F5F5F4] dark:bg-white/[0.04] border border-[#E7E5E4] dark:border-white/[0.08] flex items-center justify-center shrink-0 mt-0.5 group-hover:border-[#FED7AA] dark:group-hover:border-red-500/45 transition-colors">
                      <Icon className="w-3.5 h-3.5 text-[#737373] dark:text-zinc-400 group-hover:text-[#EA580C] dark:group-hover:text-red-400 transition-colors" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-zinc-950 dark:group-hover:text-white truncate">
                        {ev.title}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">{ev.detail}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <StatusText status={ev.status} theme={theme} />
                    {timeLabel && (
                      <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
                        {timeLabel}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Contextual Agnes Operations Rail (Crimson Glassmorphism)                */
/* -------------------------------------------------------------------------- */

interface AgnesAlert {
  id: string;
  severity: 'High' | 'Medium' | 'Low';
  category: string;
  headline: string;
  recommendation: string;
  actionLabel: string;
  targetTab: string;
}

interface AgnesContextualPanelProps {
  role: 'builder' | 'contractor';
  attendance: AttendanceRecord[];
  workRecords: WorkRecord[];
  payments: PaymentRecord[];
  disputes: DisputeRecord[];
  assignments: SiteAssignment[];
  projects: ProjectRecord[];
  agnesCases?: AgnesCaseRecord[];
  onNavigateTab: (tab: string) => void;
  onOpenAgnesDrawer: () => void;
}

export function AgnesContextualPanel({
  role,
  attendance,
  workRecords,
  payments,
  disputes,
  assignments,
  agnesCases = [],
  onNavigateTab,
  onOpenAgnesDrawer,
}: AgnesContextualPanelProps) {
  const alerts = useMemo<AgnesAlert[]>(() => {
    const items: AgnesAlert[] = [];

    const openDisputes = disputes.filter((d) => d.status !== 'Resolved');
    if (openDisputes.length > 0) {
      const totalDisputed = openDisputes.reduce((s, d) => s + (d.disputedAmountInr || 0), 0);
      items.push({
        id: 'alert-disputes',
        severity: 'High',
        category: 'Pending Dispute Review',
        headline: `${openDisputes.length} open ${openDisputes.length === 1 ? 'dispute' : 'disputes'} (₹${totalDisputed.toLocaleString('en-IN')} contested)`,
        recommendation:
          'Cross-check verified attendance OTP hashes against payment references and confirm human resolution.',
        actionLabel: 'Inspect Disputes',
        targetTab: 'disputes',
      });
    }

    const anomalousPayments = payments.filter(
      (p) => p.status === 'Failed' || p.status === 'Under Review',
    );
    if (anomalousPayments.length > 0) {
      items.push({
        id: 'alert-pay-anomaly',
        severity: 'High',
        category: 'Payment Anomaly',
        headline: `${anomalousPayments.length} wage ${anomalousPayments.length === 1 ? 'transaction' : 'transactions'} Failed or Under Review`,
        recommendation:
          'Reconcile gateway order references before re-initiating payout to prevent double settlement.',
        actionLabel: 'Open Payment Ledger',
        targetTab: 'payments',
      });
    }

    const flaggedAttendance = attendance.filter((a) => a.status === 'Flagged');
    const unverifiedShifts = attendance.filter(
      (a) => !a.otpVerified && a.status === 'Marked' && !a.locked,
    );
    if (flaggedAttendance.length > 0 || unverifiedShifts.length > 0) {
      items.push({
        id: 'alert-att',
        severity: flaggedAttendance.length > 0 ? 'High' : 'Medium',
        category: 'Attendance Discrepancy',
        headline:
          flaggedAttendance.length > 0
            ? `${flaggedAttendance.length} flagged shift(s) and ${unverifiedShifts.length} awaiting OTP/lock`
            : `${unverifiedShifts.length} shift(s) recorded without 6-digit OTP verification`,
        recommendation:
          role === 'builder'
            ? 'Verify and lock legitimate shifts or flag discrepancies before payroll clearance.'
            : 'Generate 6-digit site OTPs with workers to harden attendance proof.',
        actionLabel: role === 'builder' ? 'Audit Attendance' : 'Confirm Shifts',
        targetTab: role === 'builder' ? 'audit' : 'attendance',
      });
    }

    const pendingWork = workRecords.filter((w) => w.builderReviewStatus === 'Pending');
    if (pendingWork.length > 0) {
      items.push({
        id: 'alert-work',
        severity: 'Medium',
        category: 'Work Verification Queue',
        headline: `${pendingWork.length} work-completion ${pendingWork.length === 1 ? 'log' : 'logs'} awaiting Builder sign-off`,
        recommendation:
          role === 'builder'
            ? 'Review completed deliverables so verified wages can settle on schedule.'
            : 'Follow up with site Builder or attach Agnes Vision site proof to accelerate approval.',
        actionLabel: role === 'builder' ? 'Review Work Logs' : 'View Work Logs',
        targetTab: role === 'builder' ? 'audit' : 'attendance',
      });
    }

    const unackedAssignments = assignments.filter((a) => !a.workerAcknowledged);
    if (unackedAssignments.length > 0 && items.length < 4) {
      items.push({
        id: 'alert-unacked',
        severity: 'Low',
        category: 'Worker Onboarding Sync',
        headline: `${unackedAssignments.length} site ${unackedAssignments.length === 1 ? 'assignment' : 'assignments'} awaiting worker acknowledgement`,
        recommendation:
          'Confirm workers can see their daily rate on the Worker Dashboard to avoid later rate disputes.',
        actionLabel: role === 'builder' ? 'View Sites' : 'Open Workforce',
        targetTab: role === 'builder' ? 'projects' : 'workforce',
      });
    }

    const recentCase = agnesCases.find((c) => c.status !== 'Closed');
    if (recentCase && items.length < 4) {
      items.push({
        id: `case-${recentCase.id}`,
        severity:
          recentCase.riskLevel === 'Critical' || recentCase.riskLevel === 'High'
            ? 'High'
            : 'Medium',
        category: `Agnes ${recentCase.caseType} Case`,
        headline: recentCase.category,
        recommendation: recentCase.recommendedAction,
        actionLabel: 'Inspect Case',
        targetTab: 'disputes',
      });
    }

    return items.slice(0, 4);
  }, [attendance, workRecords, payments, disputes, assignments, agnesCases, role]);

  const { theme } = useTheme();
  const panelAgnesState = alerts.some((a) => a.severity === 'High' || a.severity === 'Medium')
    ? 'warning'
    : 'idle';

  return (
    <DotMatrixSurface
      theme={theme}
      accent="crimson"
      className="p-6 rounded-xl bg-white dark:bb-glass-dark-crimson border border-[#E7E5E4] dark:border-red-500/30 flex flex-col justify-between gap-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] dark:bg-red-600/20 border border-[#FED7AA] dark:border-red-500/35 flex items-center justify-center overflow-hidden shrink-0">
              <AgnesMascot
                state={panelAgnesState}
                size="xs"
                theme={theme}
                interactive={false}
                ariaLabel="Agnes Operations Assistant"
              />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#171717] dark:text-white">Agnes Operations Assistant</h3>
              <p className="text-[11px] text-[#737373] dark:text-zinc-400">
                Advisory analysis only · Human-in-the-loop authority
              </p>
            </div>
          </div>
          <span className="font-mono text-xs text-[#737373] dark:text-zinc-400 tabular-nums pt-0.5">
            {alerts.length} active
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="p-4 rounded-lg bg-[#FAFAF9] dark:bg-[#0D0E14]/80 border border-[#E7E5E4] dark:border-white/[0.08] flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#171717] dark:text-white">No Active Discrepancies</div>
              <p className="text-xs text-[#737373] dark:text-zinc-400 leading-relaxed">
                Attendance records, payment trails, and disputes show no unresolved conflicts. Open
                Agnes anytime for structured record summaries.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3.5 rounded-lg bg-[#FAFAF9] dark:bg-[#0D0E14]/85 border border-[#E7E5E4] dark:border-white/[0.08] hover:border-[#D6D3D1] dark:hover:border-red-500/35 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#737373] dark:text-zinc-400">{alert.category}</span>
                  <StatusText status={alert.severity} theme={theme} />
                </div>
                <div className="text-xs font-semibold text-[#171717] dark:text-white leading-snug">
                  {alert.headline}
                </div>
                <p className="text-[11px] text-[#737373] dark:text-zinc-400 leading-relaxed">{alert.recommendation}</p>
                <button
                  type="button"
                  onClick={() => onNavigateTab(alert.targetTab)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#EA580C] dark:text-red-400 hover:text-[#C2410C] dark:hover:text-red-300 transition-colors cursor-pointer"
                >
                  <span>{alert.actionLabel}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-[#E7E5E4] dark:border-white/[0.08] flex items-center justify-between gap-3">
        <span className="text-[11px] text-[#737373] dark:text-zinc-400 flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-[#737373] dark:text-zinc-400" />
          <span>Humans decide wages, disputes &amp; eligibility</span>
        </span>
        <button
          type="button"
          onClick={onOpenAgnesDrawer}
          className="px-3.5 py-2 bg-[#EA580C] hover:bg-[#C2410C] dark:bg-red-600 dark:hover:bg-red-500 dark:shadow-[0_6px_18px_rgba(220,38,38,0.28)] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open Agnes
        </button>
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Site Performance Comparison Bar Chart (Real Firestore Data Only)        */
/* -------------------------------------------------------------------------- */

interface SitePerformanceChartProps {
  projects: ProjectRecord[];
  assignments: SiteAssignment[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  title?: string;
  subtitle?: string;
  onSelectSite?: (projectId: string) => void;
}

export function SitePerformanceChart({
  projects,
  assignments,
  attendance,
  payments,
  title = 'Site Performance',
  subtitle = 'Verified attendance rate, active workers, and accrued wages per site',
  onSelectSite,
}: SitePerformanceChartProps) {
  const { theme } = useTheme();

  const rows = useMemo(() => {
    return projects.map((project) => {
      const siteAssignments = assignments.filter((a) => a.projectId === project.id);
      const siteAttendance = attendance.filter((a) => a.projectId === project.id);
      const verifiedShifts = siteAttendance.filter(
        (a) => a.status === 'Verified' || a.locked || a.otpVerified,
      ).length;
      const totalShifts = siteAttendance.length;
      const verificationPct =
        totalShifts > 0 ? Math.round((verifiedShifts / totalShifts) * 100) : 0;
      const accruedInr = siteAttendance.reduce((sum, a) => sum + (a.wageEarnedInr || 0), 0);
      const paidInr = payments
        .filter((p) => p.projectId === project.id && p.status === 'Successful')
        .reduce((sum, p) => sum + (p.amountInr || 0), 0);

      return {
        id: project.id,
        name: project.name,
        code: project.siteCode || '',
        workers: siteAssignments.length,
        totalShifts,
        verifiedShifts,
        verificationPct,
        accruedInr,
        paidInr,
      };
    });
  }, [projects, assignments, attendance, payments]);

  return (
    <DotMatrixSurface
      theme={theme}
      accent="neutral"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-white">
              {title}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
          </div>
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
            {rows.length} {rows.length === 1 ? 'site' : 'sites'}
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="py-10 px-4 text-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-white/[0.08] rounded-xl">
            No site records yet. Create or assign a site to compare attendance and wage performance.
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => onSelectSite?.(row.id)}
                className={`w-full text-left p-3.5 rounded-xl bg-zinc-50/80 dark:bg-[#0D0E14]/75 border border-zinc-200/80 dark:border-white/[0.07] transition-colors space-y-2 ${
                  onSelectSite
                    ? 'hover:border-zinc-300 dark:hover:border-red-500/35 cursor-pointer'
                    : 'cursor-default'
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                      {row.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
                      {row.code ? `${row.code} · ` : ''}
                      {row.workers} {row.workers === 1 ? 'worker' : 'workers'} · {row.verifiedShifts}/{row.totalShifts} shifts verified
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-white tabular-nums">
                      ₹{row.accruedInr.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {row.totalShifts > 0 ? `${row.verificationPct}% verified` : 'No shifts yet'}
                    </div>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-200/80 dark:bg-white/[0.07] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${row.totalShifts > 0 ? Math.max(4, row.verificationPct) : 0}%` }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.65, ease: BB_EASE }}
                    className={`h-full rounded-full ${
                      row.verificationPct >= 75
                        ? 'bg-emerald-500'
                        : row.verificationPct >= 40
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                    }`}
                  />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. 7-Day Wage Trend Line Chart (Real Firestore Data Only)                  */
/* -------------------------------------------------------------------------- */

interface WageTrendLineChartProps {
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  title?: string;
  subtitle?: string;
}

export function WageTrendLineChart({
  attendance,
  payments,
  title = '7-Day Wage Trend',
  subtitle = 'Accrued daily shift wages versus recorded payouts',
}: WageTrendLineChartProps) {
  const { theme, isDark } = useTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const byDate = new Map<string, { label: string; dateKey: string; accrued: number; paid: number }>();
    const today = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate(),
      ).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      byDate.set(dateKey, { label, dateKey, accrued: 0, paid: 0 });
    }

    for (const att of attendance) {
      const bucket = byDate.get(att.dateKey);
      if (bucket) {
        bucket.accrued += att.wageEarnedInr || 0;
      }
    }

    for (const pay of payments) {
      if (pay.status !== 'Successful' && pay.status !== 'Pending' && pay.status !== 'Processing') {
        continue;
      }
      const created = pay.createdAt;
      let dateObj: Date | null = null;
      if (created && typeof created === 'object' && 'toDate' in created && typeof created.toDate === 'function') {
        dateObj = created.toDate();
      } else if (created && typeof created === 'string') {
        const parsed = new Date(created);
        if (!Number.isNaN(parsed.getTime())) dateObj = parsed;
      }
      if (!dateObj) continue;
      const dateKey = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
        dateObj.getDate(),
      ).padStart(2, '0')}`;
      const bucket = byDate.get(dateKey);
      if (bucket && pay.status === 'Successful') {
        bucket.paid += pay.amountInr || 0;
      }
    }

    return Array.from(byDate.values());
  }, [attendance, payments]);

  const hasData = series.some((pt) => pt.accrued > 0 || pt.paid > 0);
  const maxVal = Math.max(100, ...series.map((pt) => Math.max(pt.accrued, pt.paid)));

  const width = 420;
  const height = 148;
  const padX = 24;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const toCoords = (values: number[]) =>
    values.map((val, idx) => {
      const x = padX + (values.length > 1 ? (idx / (values.length - 1)) * usableW : usableW / 2);
      const y = height - padY - (val / maxVal) * usableH;
      return { x, y, val };
    });

  const accruedCoords = toCoords(series.map((s) => s.accrued));
  const paidCoords = toCoords(series.map((s) => s.paid));
  const accruedLine = accruedCoords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const paidLine = paidCoords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath =
    accruedCoords.length > 0
      ? `${accruedLine} L${accruedCoords[accruedCoords.length - 1].x},${height - padY} L${accruedCoords[0].x},${height - padY} Z`
      : '';

  const totalAccrued = series.reduce((sum, s) => sum + s.accrued, 0);
  const totalPaid = series.reduce((sum, s) => sum + s.paid, 0);

  return (
    <DotMatrixSurface
      theme={theme}
      accent="emerald"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-white">
              {title}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums shrink-0">
            <span className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              ₹{totalAccrued.toLocaleString('en-IN')}
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              ₹{totalPaid.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {!hasData ? (
          <div className="py-10 px-4 text-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-white/[0.08] rounded-xl">
            No attendance or payout records in the last 7 days. Trends populate automatically from live records.
          </div>
        ) : (
          <div className="space-y-2">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible" aria-label={title}>
              <defs>
                <linearGradient id="bbWageArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EF4444" stopOpacity={isDark ? 0.24 : 0.16} />
                  <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((t) => {
                const y = height - padY - t * usableH;
                return (
                  <line
                    key={t}
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
                    strokeDasharray="3 4"
                  />
                );
              })}
              {areaPath && <path d={areaPath} fill="url(#bbWageArea)" />}
              <motion.path
                d={accruedLine}
                fill="none"
                stroke="#EF4444"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.75, ease: BB_EASE }}
              />
              <motion.path
                d={paidLine}
                fill="none"
                stroke="#10B981"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.85, ease: BB_EASE }}
              />
              {accruedCoords.map((pt, idx) => (
                <g
                  key={series[idx].dateKey}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle cx={pt.x} cy={pt.y} r={hoveredIdx === idx ? 5 : 3} fill="#EF4444" />
                  <circle
                    cx={paidCoords[idx].x}
                    cy={paidCoords[idx].y}
                    r={hoveredIdx === idx ? 5 : 3}
                    fill="#10B981"
                  />
                  <rect
                    x={pt.x - 18}
                    y={0}
                    width={36}
                    height={height}
                    fill="transparent"
                  />
                </g>
              ))}
            </svg>
            <div className="flex items-center justify-between px-4 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
              {series.map((s, idx) => (
                <span
                  key={s.dateKey}
                  className={hoveredIdx === idx ? 'text-zinc-900 dark:text-white font-semibold' : ''}
                >
                  {s.label}
                </span>
              ))}
            </div>
            {hoveredIdx !== null && (
              <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 text-center tabular-nums">
                {series[hoveredIdx].dateKey}: Accrued ₹{series[hoveredIdx].accrued.toLocaleString('en-IN')} · Paid ₹{series[hoveredIdx].paid.toLocaleString('en-IN')}
              </div>
            )}
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Attendance Overview Donut Chart (Verified / Pending / Flagged-Absent)   */
/* -------------------------------------------------------------------------- */

interface AttendanceOverviewDonutChartProps {
  attendance: AttendanceRecord[];
  title?: string;
  subtitle?: string;
}

export function AttendanceOverviewDonutChart({
  attendance,
  title = 'Attendance Overview',
  subtitle = 'Present/verified, pending review, and absent/flagged shifts',
}: AttendanceOverviewDonutChartProps) {
  const { theme, isDark } = useTheme();

  const stats = useMemo(() => {
    let verified = 0;
    let pending = 0;
    let absentOrFlagged = 0;

    for (const a of attendance) {
      if (a.status === 'Verified' || a.locked || a.otpVerified) {
        verified += 1;
      } else if (a.status === 'Flagged') {
        absentOrFlagged += 1;
      } else {
        pending += 1;
      }
    }

    const total = verified + pending + absentOrFlagged;
    const segments = [
      { key: 'verified', label: 'Present / Verified', value: verified, color: '#10B981' },
      { key: 'pending', label: 'Pending / Marked', value: pending, color: '#F59E0B' },
      { key: 'absent', label: 'Flagged / Disputed', value: absentOrFlagged, color: '#EF4444' },
    ];
    return { total, segments };
  }, [attendance]);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <DotMatrixSurface
      theme={theme}
      accent="emerald"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-white">
              {title}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
          </div>
          <CalendarCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        </div>

        {stats.total === 0 ? (
          <div className="py-10 px-4 text-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-white/[0.08] rounded-xl">
            No attendance records yet. Shifts will appear here once logged.
          </div>
        ) : (
          <div className="flex items-center gap-6">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-label={title}>
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
                  strokeWidth="10"
                />
                {stats.segments.map((seg) => {
                  if (seg.value === 0) return null;
                  const frac = seg.value / stats.total;
                  const dash = frac * circumference;
                  const currentOffset = runningOffset;
                  runningOffset += dash;
                  return (
                    <circle
                      key={seg.key}
                      cx="48"
                      cy="48"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="10"
                      strokeDasharray={`${dash} ${circumference - dash}`}
                      strokeDashoffset={-currentOffset}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
                  {stats.total}
                </span>
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">Shifts</span>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              {stats.segments.map((seg) => {
                const pct = Math.round((seg.value / stats.total) * 100);
                return (
                  <div key={seg.key} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      {seg.label}
                    </span>
                    <span className="font-mono font-semibold text-zinc-900 dark:text-white tabular-nums">
                      {seg.value} <span className="text-zinc-500 font-normal">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Wage Overview Bar Chart (Paid / Pending / Disputed)                     */
/* -------------------------------------------------------------------------- */

interface WageOverviewBarChartProps {
  payments: PaymentRecord[];
  disputes: DisputeRecord[];
  title?: string;
  subtitle?: string;
}

export function WageOverviewBarChart({
  payments,
  disputes,
  title = 'Wage Overview',
  subtitle = 'Recorded paid, pending, and disputed wage amounts',
}: WageOverviewBarChartProps) {
  const { theme } = useTheme();

  const bars = useMemo(() => {
    const paid = payments
      .filter((p) => p.status === 'Successful')
      .reduce((sum, p) => sum + (p.amountInr || 0), 0);
    const pending = payments
      .filter((p) => p.status === 'Created' || p.status === 'Pending' || p.status === 'Processing')
      .reduce((sum, p) => sum + (p.amountInr || 0), 0);
    const disputed =
      payments
        .filter((p) => p.status === 'Under Review' || p.status === 'Failed')
        .reduce((sum, p) => sum + (p.amountInr || 0), 0) +
      disputes
        .filter(
          (d) =>
            d.status === 'Open' ||
            d.status === 'Agnes Mediating' ||
            d.status === 'Human Review Required',
        )
        .reduce((sum, d) => sum + (d.disputedAmountInr || 0), 0);

    const max = Math.max(1, paid, pending, disputed);
    const total = paid + pending + disputed;
    return {
      total,
      items: [
        { key: 'paid', label: 'Paid', amount: paid, pct: (paid / max) * 100, color: 'bg-emerald-500' },
        { key: 'pending', label: 'Pending', amount: pending, pct: (pending / max) * 100, color: 'bg-amber-500' },
        { key: 'disputed', label: 'Disputed', amount: disputed, pct: (disputed / max) * 100, color: 'bg-red-500' },
      ],
    };
  }, [payments, disputes]);

  return (
    <DotMatrixSurface
      theme={theme}
      accent="neutral"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-white">
              {title}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
          </div>
          <CreditCard className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
        </div>

        {bars.total === 0 ? (
          <div className="py-10 px-4 text-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-white/[0.08] rounded-xl">
            No wage or payment records yet. Breakdowns populate from live Firestore records.
          </div>
        ) : (
          <div className="space-y-3.5 pt-1">
            {bars.items.map((item) => (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-700 dark:text-zinc-300">{item.label}</span>
                  <span className="font-mono font-semibold text-zinc-900 dark:text-white tabular-nums">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-zinc-200/80 dark:bg-white/[0.07] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${item.amount > 0 ? Math.max(4, item.pct) : 0}%` }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.65, ease: BB_EASE }}
                    className={`h-full rounded-full ${item.color}`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. Attendance Trend Line Chart (Real Firestore Data Only)                 */
/* -------------------------------------------------------------------------- */

interface AttendanceTrendLineChartProps {
  attendance: AttendanceRecord[];
  title?: string;
  subtitle?: string;
}

export function AttendanceTrendLineChart({
  attendance,
  title = 'Attendance Trend',
  subtitle = 'Total logged shifts and verified shifts over the last 7 days',
}: AttendanceTrendLineChartProps) {
  const { theme, isDark } = useTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const byDate = new Map<string, { label: string; dateKey: string; total: number; verified: number }>();
    const today = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate(),
      ).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      byDate.set(dateKey, { label, dateKey, total: 0, verified: 0 });
    }

    for (const a of attendance) {
      const bucket = byDate.get(a.dateKey);
      if (!bucket) continue;
      bucket.total += 1;
      if (a.status === 'Verified' || a.locked || a.otpVerified) {
        bucket.verified += 1;
      }
    }

    return Array.from(byDate.values());
  }, [attendance]);

  const hasData = series.some((s) => s.total > 0);
  const maxVal = Math.max(1, ...series.map((s) => s.total));
  const width = 440;
  const height = 148;
  const padX = 24;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const toCoords = (vals: number[]) =>
    vals.map((val, idx) => ({
      x: padX + (vals.length > 1 ? (idx / (vals.length - 1)) * usableW : usableW / 2),
      y: height - padY - (val / maxVal) * usableH,
      val,
    }));

  const totalCoords = toCoords(series.map((s) => s.total));
  const verifiedCoords = toCoords(series.map((s) => s.verified));
  const totalPath = totalCoords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const verifiedPath = verifiedCoords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath =
    totalCoords.length > 0
      ? `${totalPath} L${totalCoords[totalCoords.length - 1].x},${height - padY} L${totalCoords[0].x},${height - padY} Z`
      : '';

  const totalCount = series.reduce((sum, s) => sum + s.total, 0);
  const verifiedCount = series.reduce((sum, s) => sum + s.verified, 0);

  return (
    <DotMatrixSurface
      theme={theme}
      accent="neutral"
      className="p-6 rounded-2xl bb-glass-dark transition-colors hover:border-zinc-300 dark:hover:border-white/[0.17]"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-white">
              {title}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums shrink-0">
            <span className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              {totalCount} logged
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {verifiedCount} verified
            </span>
          </div>
        </div>

        {!hasData ? (
          <div className="py-10 px-4 text-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-white/[0.08] rounded-xl">
            No attendance logged in the last 7 days. The trend line updates automatically as shifts are recorded.
          </div>
        ) : (
          <div className="space-y-2">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible" aria-label={title}>
              <defs>
                <linearGradient id="bbAttArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EF4444" stopOpacity={isDark ? 0.22 : 0.14} />
                  <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((t) => {
                const y = height - padY - t * usableH;
                return (
                  <line
                    key={t}
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
                    strokeDasharray="3 4"
                  />
                );
              })}
              {areaPath && <path d={areaPath} fill="url(#bbAttArea)" />}
              <motion.path
                d={totalPath}
                fill="none"
                stroke="#EF4444"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.7, ease: BB_EASE }}
              />
              <motion.path
                d={verifiedPath}
                fill="none"
                stroke="#10B981"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.85, ease: BB_EASE }}
              />
              {totalCoords.map((pt, idx) => (
                <g
                  key={series[idx].dateKey}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle cx={pt.x} cy={pt.y} r={hoveredIdx === idx ? 5 : 3} fill="#EF4444" />
                  <circle
                    cx={verifiedCoords[idx].x}
                    cy={verifiedCoords[idx].y}
                    r={hoveredIdx === idx ? 5 : 3}
                    fill="#10B981"
                  />
                  <rect x={pt.x - 18} y={0} width={36} height={height} fill="transparent" />
                </g>
              ))}
            </svg>
            <div className="flex items-center justify-between px-4 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
              {series.map((s, idx) => (
                <span
                  key={s.dateKey}
                  className={hoveredIdx === idx ? 'text-zinc-900 dark:text-white font-semibold' : ''}
                >
                  {s.label}
                </span>
              ))}
            </div>
            {hoveredIdx !== null && (
              <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 text-center tabular-nums">
                {series[hoveredIdx].dateKey}: {series[hoveredIdx].total} logged · {series[hoveredIdx].verified} verified
              </div>
            )}
          </div>
        )}
      </div>
    </DotMatrixSurface>
  );
}

export { Users };
