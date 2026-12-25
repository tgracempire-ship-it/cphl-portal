export default function WorkspaceLoading() {
  return (
    <div
      className="workspace-loading"
      role="status"
      aria-label="Loading your workspace"
    >
      <p>Loading your workspace…</p>
      <div className="loading-title" aria-hidden="true" />
      <div className="loading-summary" aria-hidden="true" />
      <div className="loading-content" aria-hidden="true">
        <div />
        <div />
      </div>
    </div>
  );
}
