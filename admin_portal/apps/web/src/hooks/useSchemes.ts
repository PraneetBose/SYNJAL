import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { Scheme } from "@/types/domain";

/** Schemes in the caller's jurisdiction (the API scopes them). */
export const useSchemes = () =>
  useQuery({ queryKey: ["/schemes", "all"], queryFn: async () => (await apiFetch<Scheme[]>("/schemes?limit=100")).data });
