"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid place-items-center">
      <div className="panel" role="alert">
        <h2>Unable to load this experience.</h2>
        <button className="primary" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}
