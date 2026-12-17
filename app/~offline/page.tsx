export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <main className="mx-auto max-w-md pt-[calc(1.5rem+env(safe-area-inset-top))] pr-[calc(1.5rem+env(safe-area-inset-right))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pl-[calc(1.5rem+env(safe-area-inset-left))]">
      <h1 className="text-xl font-semibold">You're offline</h1>
      <p className="mt-2 text-mono-300">
        This page isn't available without a connection. Your workouts are stored on this device and will sync when you're back online.
      </p>
      <a className="mt-4 inline-block rounded-lg bg-mint-600 px-4 py-3 font-medium text-mono-950 hover:bg-mint-700" href="/">
        Back to workouts
      </a>
    </main>
  );
}
