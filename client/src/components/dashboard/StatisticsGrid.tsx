import { StatCard, type StatCardItem } from './StatCard';

export function StatisticsGrid({ stats }: { stats: StatCardItem[] }) {
  return (
    <section aria-label="Key statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((item) => (
        <StatCard key={item.id} item={item} />
      ))}
    </section>
  );
}
