import { z } from "zod";
import { nightsBetween } from "./model";

const day = z.iso.date();
const stayFields = {
  destination: z.string().trim().min(2).max(100),
  arrival: day,
  departure: day,
  adults: z.number().int().min(1).max(6),
};

function validateDates(trip: { arrival: string; departure: string }, ctx: z.RefinementCtx) {
  const nights = nightsBetween(trip.arrival, trip.departure);
  if (nights < 1 || nights > 30)
    ctx.addIssue({
      code: "custom",
      path: ["departure"],
      message: "Escolha uma estadia de 1 a 30 noites.",
    });
  if (trip.arrival < new Date().toISOString().slice(0, 10))
    ctx.addIssue({
      code: "custom",
      path: ["arrival"],
      message: "A data de chegada não pode estar no passado.",
    });
}

export const quoteSchema = z.object(stayFields).superRefine(validateDates);
export const tripSchema = z
  .object({
    ...stayFields,
    budget: z.number().finite().min(1).max(10_000_000).optional(),
  })
  .superRefine(validateDates);
