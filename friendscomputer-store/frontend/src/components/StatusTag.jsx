const COLORS = {
  pending: 'tag-amber',
  paid: 'tag-blue',
  shipped: 'tag-purple',
  delivered: 'tag-green',
  cancelled: 'tag-red',
};

export default function StatusTag({ status }) {
  return <span className={`tag tag-status ${COLORS[status] || ''}`}>{status}</span>;
}
