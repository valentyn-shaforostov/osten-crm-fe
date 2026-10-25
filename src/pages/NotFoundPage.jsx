import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 text-center">
      <div>
        <p className="text-sm font-semibold text-slate-500">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Сторінку не знайдено</h1>
        <p className="mt-3 text-sm text-slate-600">Перевірте адресу або поверніться на головну сторінку.</p>
        <Link className="mt-6 inline-flex h-11 items-center rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800" to="/">На головну</Link>
      </div>
    </main>
  );
}
