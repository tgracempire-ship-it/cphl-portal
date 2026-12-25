"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="page-width py-16">
      <h1 className="text-2xl font-semibold">
        This workspace is temporarily unavailable.
      </h1>
      <p className="my-5 text-foreground-muted">
        Please try again in a moment. If you were submitting a form, check its
        current status before trying again.
      </p>
      <button
        onClick={reset}
        className="rounded-md bg-primary px-5 py-3 text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}
