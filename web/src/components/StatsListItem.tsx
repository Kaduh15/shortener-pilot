import type { LinkStats } from "../api";
import { formatClicks, formatDate, formatDateTime } from "../format";

interface StatsListItemProps {
  link: LinkStats;
}

export function StatsListItem({ link }: StatsListItemProps) {
  const date = formatDate(link.createdAt);

  return (
    <li className="stats-item">
      <a
        className="stats-item-link"
        href={`/stats/${encodeURIComponent(link.code)}`}
        aria-label={`Ver estatísticas de ${link.shortUrl}: ${link.clicks} cliques, criado em ${date}`}
      >
        <span className="stats-item-short">{link.shortUrl}</span>
        <span className="stats-item-original" title={link.originalUrl}>
          {link.originalUrl}
        </span>
        <span className="stats-item-meta">
          <strong>{formatClicks(link.clicks)}</strong> cliques · criado em{" "}
          <time dateTime={link.createdAt} title={formatDateTime(link.createdAt)}>
            {date}
          </time>
        </span>
      </a>
    </li>
  );
}
