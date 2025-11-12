'use client';

import { useMemo, useState } from 'react';
import {
  DETECTION_RULES,
  EMAILS,
  EmailInsight,
  EmailSeverity,
  TIMELINE,
  TimelineEvent,
} from '@/data/email-samples';
import { formatDateTime, severityColor, statusColor, timeSince } from '@/lib/format';

type TimeRange = '6h' | '24h' | '72h' | '168h';

const TIME_RANGE_TO_HOURS: Record<TimeRange, number> = {
  '6h': 6,
  '24h': 24,
  '72h': 72,
  '168h': 168,
};

const SEVERITY_ORDER: EmailSeverity[] = ['critical', 'high', 'medium', 'low'];

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

function getTimeThreshold(range: TimeRange) {
  const hours = TIME_RANGE_TO_HOURS[range];
  return Date.now() - hours * 60 * 60 * 1000;
}

function computeMetrics(emails: EmailInsight[]) {
  const total = emails.length;
  const critical = emails.filter((email) => email.severity === 'critical').length;
  const high = emails.filter((email) => email.severity === 'high').length;
  const quarantined = emails.filter((email) => email.status === 'quarantined').length;
  const open = emails.filter((email) => email.status === 'open' || email.status === 'investigating').length;
  const avgRisk =
    emails.reduce((acc, email) => acc + email.riskScore, 0) / (emails.length || 1);
  const trendingTags = emails
    .flatMap((email) => email.tags)
    .reduce<Record<string, number>>((acc, tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {});

  const topTags = Object.entries(trendingTags)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([tag, count]) => ({ tag, count }));

  return {
    total,
    critical,
    high,
    quarantined,
    open,
    avgRisk: Math.round(avgRisk),
    topTags,
  };
}

function riskColor(score: number) {
  if (score >= 90) return 'from-rose-500/60 to-rose-500/20 text-rose-200';
  if (score >= 75) return 'from-amber-500/60 to-amber-500/20 text-amber-200';
  if (score >= 50) return 'from-sky-500/60 to-sky-500/20 text-sky-200';
  return 'from-emerald-500/60 to-emerald-500/20 text-emerald-200';
}

function timelineAccent(type: TimelineEvent['type']) {
  switch (type) {
    case 'alert':
      return 'border-amber-400/60';
    case 'investigation':
      return 'border-sky-400/60';
    case 'mitigation':
      return 'border-emerald-400/60';
    case 'intel':
      return 'border-purple-400/60';
    default:
      return 'border-slate-400/60';
  }
}

const severityLabels: Record<EmailSeverity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const classificationLabels: Record<EmailInsight['classification'], string> = {
  phishing: 'Phishing',
  malware: 'Malware',
  spam: 'Spam',
  exfiltration: 'Exfiltration',
  unknown: 'Unknown',
};

export function EmailMonitoringDashboard() {
  const [timeRange, setTimeRange] = useState<TimeRange>('24h');
  const [severityFilter, setSeverityFilter] = useState<EmailSeverity[]>(['critical', 'high', 'medium', 'low']);
  const [classificationFilter, setClassificationFilter] =
    useState<EmailInsight['classification'] | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showOnlyActionable, setShowOnlyActionable] = useState(true);
  const [selectedEmail, setSelectedEmail] = useState<EmailInsight | null>(EMAILS[0]);

  const threshold = getTimeThreshold(timeRange);

  const filteredEmails = useMemo(() => {
    return EMAILS.filter((email) => {
      const withinTime = new Date(email.receivedAt).getTime() >= threshold;
      const matchesSeverity = severityFilter.includes(email.severity);
      const matchesClassification =
        classificationFilter === 'all' || email.classification === classificationFilter;
      const matchesSearch =
        searchTerm.length === 0 ||
        [email.subject, email.sender, email.summary, email.tags.join(' ')]
          .join(' ')
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      const actionable =
        !showOnlyActionable ||
        email.status === 'open' ||
        email.status === 'investigating' ||
        email.severity === 'critical';

      return withinTime && matchesSeverity && matchesClassification && matchesSearch && actionable;
    }).sort((a, b) => b.riskScore - a.riskScore);
  }, [threshold, severityFilter, classificationFilter, searchTerm, showOnlyActionable]);

  const metrics = useMemo(() => computeMetrics(filteredEmails), [filteredEmails]);

  const severityBreakdown = useMemo(() => {
    return SEVERITY_ORDER.map((severity) => ({
      severity,
      count: filteredEmails.filter((email) => email.severity === severity).length,
    }));
  }, [filteredEmails]);

  const timeline = useMemo(() => {
    return TIMELINE.filter((event) => {
      if (filteredEmails.length === 0) return true;
      return event.relatedEmails.some((id) => filteredEmails.find((email) => email.id === id));
    });
  }, [filteredEmails]);

  return (
    <div className="min-h-screen bg-slate-950 pb-16 text-slate-100">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-[-20%] top-[-10%] h-[32rem] w-[32rem] rounded-full bg-rose-500/10 blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] h-[28rem] w-[28rem] rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-6 pt-10">
        <header className="mb-10 flex flex-col gap-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.4em] text-slate-400">
                Cyber Defense Platform
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Email Threat Monitoring Command Center
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['6h', '24h', '72h', '168h'] as TimeRange[]).map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={cn(
                    'rounded-full border border-white/10 px-4 py-2 text-sm font-medium transition',
                    timeRange === range
                      ? 'bg-white/10 text-white shadow-lg shadow-rose-500/10'
                      : 'text-slate-300 hover:bg-white/5'
                  )}
                >
                  {range}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {SEVERITY_ORDER.map((severity) => {
                const active = severityFilter.includes(severity);
                return (
                  <button
                    key={severity}
                    onClick={() =>
                      setSeverityFilter((prev) =>
                        prev.includes(severity)
                          ? prev.filter((item) => item !== severity)
                          : [...prev, severity]
                      )
                    }
                    className={cn(
                      'flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm capitalize transition',
                      active ? 'bg-white/10 text-white shadow-lg shadow-white/5' : 'text-slate-300 hover:bg-white/5'
                    )}
                  >
                    <span
                      className={cn(
                        'size-2 rounded-full',
                        severity === 'critical'
                          ? 'bg-rose-500'
                          : severity === 'high'
                            ? 'bg-amber-400'
                            : severity === 'medium'
                              ? 'bg-sky-400'
                              : 'bg-emerald-400'
                      )}
                    />
                    {severityLabels[severity]}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-3">
              <select
                value={classificationFilter}
                onChange={(event) =>
                  setClassificationFilter(event.target.value as EmailInsight['classification'] | 'all')
                }
                className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 outline-none ring-rose-500/40 focus:ring"
              >
                <option value="all">All classifications</option>
                {Object.entries(classificationLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={showOnlyActionable}
                  onChange={(event) => setShowOnlyActionable(event.target.checked)}
                  className="size-4 rounded border border-slate-500 bg-transparent accent-rose-500"
                />
                Actionable only
              </label>
              <div className="relative">
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search subject, sender, tags…"
                  className="w-64 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 placeholder:text-slate-400 outline-none ring-rose-500/40 focus:ring"
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs uppercase tracking-wide text-slate-500">
                  Ctrl+K
                </span>
              </div>
            </div>
          </div>
        </header>

        <section className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricTile
            title="Threats surfaced"
            value={metrics.total}
            delta={`Critical ${metrics.critical} · High ${metrics.high}`}
            gradient="from-rose-500/20 via-rose-500/5 to-transparent"
          />
          <MetricTile
            title="Quarantined"
            value={metrics.quarantined}
            delta={`${metrics.open} still actionable`}
            gradient="from-amber-500/20 via-amber-500/5 to-transparent"
          />
          <MetricTile
            title="Average risk score"
            value={metrics.avgRisk}
            delta={metrics.topTags.map(({ tag, count }) => `${tag}(${count})`).join(' · ') || 'No tags'}
            suffix=" / 100"
            gradient="from-sky-500/20 via-sky-500/5 to-transparent"
          />
          <SeveritySummary breakdown={severityBreakdown} />
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
          <div className="space-y-6">
            <EmailTable
              emails={filteredEmails}
              onSelect={(email) => setSelectedEmail(email)}
              selection={selectedEmail?.id ?? null}
            />
            <TimelinePanel events={timeline} />
          </div>
          <div className="space-y-6">
            <EmailDetail email={selectedEmail ?? filteredEmails[0] ?? EMAILS[0]} />
            <RulePanel />
            <IntelligencePanel />
          </div>
        </section>
      </div>
    </div>
  );
}

function MetricTile({
  title,
  value,
  delta,
  suffix,
  gradient,
}: {
  title: string;
  value: number;
  delta: string;
  suffix?: string;
  gradient: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-6">
      <div className={cn('absolute inset-0 bg-gradient-to-br opacity-60', gradient)} />
      <div className="relative flex flex-col gap-3">
        <span className="text-xs uppercase tracking-[0.35em] text-slate-400">{title}</span>
        <div className="flex items-baseline gap-2 text-4xl font-semibold text-white">
          {value}
          {suffix && <span className="text-base font-normal text-slate-400">{suffix}</span>}
        </div>
        <span className="text-sm text-slate-300">{delta}</span>
      </div>
    </div>
  );
}

function SeveritySummary({
  breakdown,
}: {
  breakdown: Array<{ severity: EmailSeverity; count: number }>;
}) {
  const total = breakdown.reduce((acc, item) => acc + item.count, 0) || 1;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-6">
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-sky-500/5 to-transparent opacity-70" />
      <div className="relative flex h-full flex-col justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-[0.35em] text-slate-400">
            Severity coverage
          </span>
          <div className="mt-3 space-y-3 text-sm text-slate-200">
            {breakdown.map(({ severity, count }) => (
              <div key={severity} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'size-2 rounded-full',
                      severity === 'critical'
                        ? 'bg-rose-500'
                        : severity === 'high'
                          ? 'bg-amber-400'
                          : severity === 'medium'
                            ? 'bg-sky-400'
                            : 'bg-emerald-400'
                    )}
                  />
                  <span className="capitalize text-slate-200">{severity}</span>
                </div>
                <span className="font-semibold text-white">{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
            <div className="flex h-full w-full">
              {breakdown.map(({ severity, count }) => (
                <div
                  key={severity}
                  style={{ width: `${(count / total) * 100}%` }}
                  className={cn(
                    'h-full',
                    severity === 'critical'
                      ? 'bg-rose-500/80'
                      : severity === 'high'
                        ? 'bg-amber-400/80'
                        : severity === 'medium'
                          ? 'bg-sky-400/80'
                          : 'bg-emerald-400/80'
                  )}
                />
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Distribution of surfaced threats across severities for the selected window.
          </p>
        </div>
      </div>
    </div>
  );
}

function EmailTable({
  emails,
  onSelect,
  selection,
}: {
  emails: EmailInsight[];
  onSelect: (email: EmailInsight) => void;
  selection: string | null;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
      <header className="flex items-center justify-between border-b border-white/5 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Live email telemetry</h2>
          <p className="text-sm text-slate-400">
            Prioritized queue of suspicious messages correlated across vendors.
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.25em] text-slate-400">
          {emails.length} items
        </span>
      </header>
      <div className="max-h-[26rem] overflow-y-auto">
        <table className="min-w-full divide-y divide-white/5 text-sm">
          <thead className="bg-white/[0.02] text-left text-slate-400">
            <tr>
              <th className="px-6 py-3 font-medium">Subject</th>
              <th className="px-4 py-3 font-medium">Sender</th>
              <th className="px-4 py-3 font-medium">Risk</th>
              <th className="px-4 py-3 font-medium">Severity</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Received</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-slate-200">
            {emails.map((email) => (
              <tr
                key={email.id}
                onClick={() => onSelect(email)}
                className={cn(
                  'cursor-pointer transition hover:bg-white/[0.04]',
                  selection === email.id ? 'bg-white/[0.08]' : undefined
                )}
              >
                <td className="px-6 py-4 align-top">
                  <div className="flex flex-col gap-1">
                    <span className="font-medium text-white">{email.subject}</span>
                    <div className="flex flex-wrap gap-1 text-xs text-slate-400">
                      {email.tags.map((tag) => (
                        <span key={tag} className="rounded-full border border-white/10 px-2 py-0.5">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 align-top">
                  <div className="flex flex-col">
                    <span>{email.sender}</span>
                    <span className="text-xs text-slate-500">{email.senderDomain}</span>
                  </div>
                </td>
                <td className="px-4 py-4 align-top">
                  <div
                    className={cn(
                      'flex w-20 items-center justify-between rounded-full bg-gradient-to-r px-3 py-1 text-xs font-semibold',
                      riskColor(email.riskScore)
                    )}
                  >
                    <span>{email.riskScore}</span>
                    <span>/ 100</span>
                  </div>
                </td>
                <td className="px-4 py-4 align-top">
                  <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium capitalize', severityColor(email.severity))}>
                    {email.severity}
                  </span>
                </td>
                <td className="px-4 py-4 align-top">
                  <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium capitalize', statusColor(email.status))}>
                    {email.status}
                  </span>
                </td>
                <td className="px-4 py-4 align-top text-xs text-slate-400">{timeSince(email.receivedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {emails.length === 0 && (
          <div className="flex h-48 flex-col items-center justify-center gap-2 text-sm text-slate-400">
            <p>No threats match the current filters.</p>
            <p>Relax filters to review historical telemetry.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function EmailDetail({ email }: { email: EmailInsight | undefined }) {
  if (!email) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-sm text-slate-300">
        Select an email from the telemetry table to review deep context.
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <span className={cn('inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold capitalize', severityColor(email.severity))}>
            {email.severity} risk
          </span>
          <h3 className="text-lg font-semibold text-white">{email.subject}</h3>
          <p className="text-sm text-slate-400">
            {email.sender} · {formatDateTime(email.receivedAt)}
          </p>
        </div>
        <div className={cn('rounded-full px-4 py-2 text-sm font-semibold uppercase tracking-[0.3em]', statusColor(email.status))}>
          {email.status}
        </div>
      </div>

      <section className="space-y-2 text-sm text-slate-200">
        <span className="text-xs uppercase tracking-[0.35em] text-slate-400">Summary</span>
        <p className="leading-relaxed text-slate-200">{email.summary}</p>
      </section>

      <section className="grid gap-3 text-xs uppercase tracking-[0.4em] text-slate-400">
        <div className="flex flex-wrap gap-2 text-xs normal-case text-slate-300">
          <span className="rounded-full border border-white/10 px-3 py-1 uppercase tracking-[0.25em] text-slate-400">
            {classificationLabels[email.classification]}
          </span>
          <span className="rounded-full border border-white/10 px-3 py-1 uppercase tracking-[0.25em] text-slate-400">
            Flagged by {email.flaggedBy}
          </span>
          {email.attachments.length > 0 && (
            <span className="rounded-full border border-white/10 px-3 py-1 uppercase tracking-[0.25em] text-slate-400">
              Attachments {email.attachments.length}
            </span>
          )}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <BulletList title="Detection signals" items={email.matchingRules} />
        <BulletList title="Anomaly telemetry" items={email.anomalies} />
      </div>

      <section className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-4">
        <h4 className="text-xs uppercase tracking-[0.35em] text-emerald-200">Recommended actions</h4>
        <p className="mt-2 text-sm text-emerald-100">{email.actionTaken}</p>
      </section>
    </div>
  );
}

function BulletList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-xs uppercase tracking-[0.35em] text-slate-400">{title}</h4>
      <ul className="mt-3 space-y-2 text-sm text-slate-200">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-1 size-1.5 rounded-full bg-emerald-400" />
            <span className="leading-relaxed text-slate-200">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TimelinePanel({ events }: { events: TimelineEvent[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
      <header className="flex items-center justify-between border-b border-white/5 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Active incident timeline</h2>
          <p className="text-sm text-slate-400">
            Track cross-team response status for the selected subset of threats.
          </p>
        </div>
        <span className="text-xs uppercase tracking-[0.3em] text-slate-500">SLA: <strong className="font-semibold text-white">4h</strong></span>
      </header>
      <div className="max-h-[18rem] overflow-y-auto px-6 py-4">
        <ol className="relative border-l border-white/10 pl-6">
          {events.map((event) => (
            <li key={event.id} className="mb-6 ml-2">
              <span className={cn('absolute left-[-0.75rem] mt-1 size-3 rounded-full border-2 bg-slate-950', timelineAccent(event.type))} />
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-white">{event.title}</h3>
                <span className="text-xs uppercase tracking-[0.3em] text-slate-500">
                  {formatDateTime(event.timestamp)}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-300">{event.description}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-400">
                <span className="rounded-full border border-white/10 px-2 py-0.5">
                  {event.owner}
                </span>
                <span className="rounded-full border border-white/10 px-2 py-0.5 uppercase tracking-[0.25em]">
                  {event.status}
                </span>
                {event.relatedEmails.map((id) => (
                  <span key={id} className="rounded-full border border-white/10 px-2 py-0.5">
                    {id}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function RulePanel() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
      <header className="border-b border-white/5 px-6 py-4">
        <h2 className="text-lg font-semibold text-white">Adaptive detection rules</h2>
        <p className="text-sm text-slate-400">
          Review which detections are driving escalations. Precision reflects the last 7 days.
        </p>
      </header>
      <div className="max-h-[20rem] overflow-y-auto px-6 py-4">
        <ul className="space-y-4">
          {DETECTION_RULES.map((rule) => (
            <li key={rule.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">{rule.name}</h3>
                <span className={cn('rounded-full px-2 py-1 text-xs font-semibold uppercase tracking-[0.25em]', severityColor(rule.severity))}>
                  {rule.severity}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-300">{rule.description}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-400">
                <span className="rounded-full border border-white/10 px-3 py-1 uppercase tracking-[0.25em]">
                  {rule.matchCount7d} matches / 7d
                </span>
                <span className="rounded-full border border-white/10 px-3 py-1 uppercase tracking-[0.25em]">
                  {Math.round(rule.precision * 100)}% precision
                </span>
                <span className="rounded-full border border-white/10 px-3 py-1 uppercase tracking-[0.25em]">
                  Owner {rule.owner}
                </span>
                <span className="rounded-full border border-white/10 px-3 py-1 uppercase tracking-[0.25em]">
                  Last {timeSince(rule.lastTriggered)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function IntelligencePanel() {
  const feed = [
    {
      id: 'intel-1',
      title: 'FIN7 spearphish kit hash correlated',
      detail:
        'Static YARA signature match across 4 quarantined messages in the past 24h. Shared indicators with ISAC feed.',
      score: 0.93,
      updatedAt: '2024-06-21T09:45:00Z',
    },
    {
      id: 'intel-2',
      title: 'OAuth consent reuse detected',
      detail:
        'Malicious application ID observed across three tenants this week. Auto-revocation enforced in Azure AD.',
      score: 0.81,
      updatedAt: '2024-06-20T23:10:00Z',
    },
    {
      id: 'intel-3',
      title: 'Vendor compromise cluster',
      detail:
        'Cross-correlation shows shared hosting provider across invoice themed malware run. Escalated to digital risk team.',
      score: 0.77,
      updatedAt: '2024-06-20T18:04:00Z',
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.02] to-white/[0.01]">
      <header className="border-b border-white/5 px-6 py-4">
        <h2 className="text-lg font-semibold text-white">Threat intelligence correlation</h2>
        <p className="text-sm text-slate-400">
          External telemetry blended with in-flight email investigations.
        </p>
      </header>
      <div className="space-y-4 px-6 py-5">
        {feed.map((item) => (
          <div key={item.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-white">{item.title}</h3>
              <span className="text-xs uppercase tracking-[0.3em] text-slate-500">
                {timeSince(item.updatedAt)}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-300">{item.detail}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400"
                style={{ width: `${Math.round(item.score * 100)}%` }}
              />
            </div>
            <span className="mt-2 inline-block text-xs uppercase tracking-[0.3em] text-slate-400">
              Confidence {Math.round(item.score * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
