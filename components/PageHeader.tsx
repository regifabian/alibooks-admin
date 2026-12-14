/** Judul halaman admin, dengan tombol aksi opsional di kanan. */
export default function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight text-forest">{title}</h1>
        <p className="mt-1 text-sm text-sage">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
