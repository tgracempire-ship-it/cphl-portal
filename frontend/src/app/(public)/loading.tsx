export default function PublicLoading() {
  return (
    <div className="page-width public-loading" role="status">
      <p>Loading CPHL…</p>
      <div className="loading-title" aria-hidden="true" />
      <div className="loading-summary" aria-hidden="true" />
    </div>
  );
}
