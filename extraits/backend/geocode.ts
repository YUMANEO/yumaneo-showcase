// Extrait du dépôt privé yumaneo-backend : supabase/functions/geocode/index.ts

import { createClient } from "@supabase/supabase-js";
import { ApiError } from "@/errors/apiError.ts";
import { createHandler } from "@/http/createHandler.ts";
import { jsonResponse } from "@/http/jsonResponse.ts";
import { readValidBody } from "@/http/readValidBody.ts";
import { requireUser } from "@/http/requireUser/requireUser.ts";
import { createGeocoderRepository } from "@/repositories/geocoder/geocoderRepository/geocoderRepository.ts";
import { suggestAddresses } from "@/services/geocoding/geocodingService/geocodingService.ts";
import { validateGeocodeQuery } from "@/services/geocoding/geocodingValidation/geocodingValidation.ts";

Deno.serve(createHandler(async (request) => {
  if (request.method !== "POST") throw new ApiError("NOT_FOUND");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) throw new ApiError("INTERNAL_ERROR");

  const client = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false },
  });
  await requireUser(request, client.auth);
  const { q } = await readValidBody(request, validateGeocodeQuery);

  return jsonResponse(await suggestAddresses(createGeocoderRepository(), q));
}));
