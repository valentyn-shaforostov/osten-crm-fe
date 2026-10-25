import { Link } from "react-router-dom";

export function ForbiddenPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 text-center">
      <div>
        <p className="text-sm font-semibold text-slate-500">403</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">Недостатньо прав</h1>
        <Link className="mt-5 inline-block text-sm font-semibold text-slate-700 underline" to="/">Повернутися</Link>
      </div>
    </main>
  );
}
