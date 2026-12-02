import { orpc } from "../lib/api";

export const planMutation = orpc.travel.plan.mutationOptions();
export const quoteMutation = orpc.travel.quote.mutationOptions();

export const travelStatusQuery = orpc.travel.status.queryOptions({
  staleTime: 30_000,
  retry: false,
});
