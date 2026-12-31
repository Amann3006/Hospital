import { useId, type ReactNode } from 'react';
import { EmptyState } from '../common/EmptyState';

export interface TableColumn<T> {
  key: string;
  header: string;
  isRowHeader?: boolean;
  render: (row: T) => ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  caption: string;
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
}: DataTableProps<T>) {
  const captionId = useId();

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="table-wrapper rounded-2xl border border-orbit-border/80 bg-orbit-surface/75"
    >
      <table className="w-full min-w-[600px] border-separate border-spacing-0 text-left text-sm">
        <caption id={captionId} className="sr-only">
          {caption}
        </caption>
        <thead className="sticky top-0 z-10 bg-orbit-elevated/95 backdrop-blur">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`border-b border-orbit-border px-4 py-3 text-xs font-semibold uppercase tracking-wider text-orbit-muted ${col.className ?? ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="transition hover:bg-orbit-elevated/45">
              {columns.map((col) =>
                col.isRowHeader ? (
                  <th
                    key={col.key}
                    scope="row"
                    className={`border-b border-orbit-border/50 px-4 py-3 font-medium text-orbit-ice ${col.className ?? ''}`}
                  >
                    {col.render(row)}
                  </th>
                ) : (
                  <td
                    key={col.key}
                    className={`border-b border-orbit-border/50 px-4 py-3 text-orbit-ice/90 ${col.className ?? ''}`}
                  >
                    {col.render(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
