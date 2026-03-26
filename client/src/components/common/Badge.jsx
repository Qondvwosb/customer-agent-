import { STATUS_LABELS } from '../../utils/constants';

export default function Badge({ status }) {
  return (
    <span className={`status-badge status-badge--${status}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}
