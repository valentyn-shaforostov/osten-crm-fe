import { installFinanceCacheGuard } from "@/features/finances/hooks/useFinances";
import { installReportCacheGuard } from "@/features/reports/utils/reportCache";
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

installReportCacheGuard(queryClient);

installFinanceCacheGuard(queryClient);
