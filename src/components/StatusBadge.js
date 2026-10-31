import { STATUS } from '@/constants/status';

// Status selalu tampil sebagai teks + warna, tidak hanya warna.
export default function StatusBadge({ status }) {
  const { label, tone } = STATUS[status] ?? { label: status, tone: 'neutral' };
  return <span className={`badge badge-${tone}`}>{label}</span>;
}
