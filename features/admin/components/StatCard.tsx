import { Wallet } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  note: string;
  icon: typeof Wallet;
  accent: string;
}

export default function StatCard({ label, value, note, icon: Icon, accent }: StatCardProps) {
  return (
    <article className="admin-stat-card">
      <div className="flex items-start justify-between">
        <p className="admin-label">{label}</p>
        <span className={`admin-stat-icon ${accent}`}><Icon size={19} /></span>
      </div>
      <p className="mt-5 text-[1.75rem] font-black tracking-tight text-white">{value}</p>
      <p className="mt-2 text-xs text-slate-500">{note}</p>
    </article>
  );
}
