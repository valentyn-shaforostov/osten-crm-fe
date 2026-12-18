import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { QueryState } from "@/features/imports/shared";
import { getActivityTypes } from "../api/activities.api";

export function ActivityTypesPage() {
  const [search, setSearch] = useState("");
  const query = useQuery({ queryKey: ["activity-types"], queryFn: ({ signal }) => getActivityTypes(signal), retry: false });
  return <Card className="min-w-0 space-y-4 p-4 sm:p-6">
    <h2 className="section-title">Види діяльності</h2>
    <Input aria-label="Пошук виду діяльності" placeholder="Пошук" value={search} onChange={(event) => setSearch(event.target.value)} />
    <QueryState query={query}>{(types) => {
      const items = types.filter(({ name }) => name.toLocaleLowerCase("uk").includes(search.trim().toLocaleLowerCase("uk")));
      return items.length
        ? <ul className="divide-y divide-outline">{items.map(({ id, name }) => <li key={id} className="py-3 [overflow-wrap:anywhere]">{name}</li>)}</ul>
        : <p className="text-sm text-copy-muted">Видів діяльності не знайдено.</p>;
    }}</QueryState>
  </Card>;
}
