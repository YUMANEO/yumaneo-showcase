// Extrait du dépôt privé yumaneo-backend : supabase/functions/_shared/services/geocoding/geocodingService/geocodingService.ts

import type { Geocoder } from "@/services/geocoding/geocoder.ts";
import { toSuggestions } from "@/services/geocoding/geocodingSuggestions/geocodingSuggestions.ts";
import type { GeocodeResponse } from "@/types/apiContract.ts";

const MAX_SUGGESTIONS = 5;

export async function suggestAddresses(
  geocoder: Geocoder,
  query: string,
): Promise<GeocodeResponse> {
  const results = await geocoder.search(query, { limit: MAX_SUGGESTIONS });
  return { suggestions: toSuggestions(results.slice(0, MAX_SUGGESTIONS)) };
}
