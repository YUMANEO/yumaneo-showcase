// Extrait du dépôt privé yumaneo-backend : supabase/functions/_shared/http/createHandler.ts

import { toApiError } from "@/errors/toApiError.ts";
import { assertPreflightAllowed, corsHeaders } from "@/http/cors.ts";
import { jsonResponse } from "@/http/jsonResponse.ts";

type Handler = (request: Request) => Promise<Response> | Response;

const NO_CONTENT = 204;

export function createHandler(
  handler: Handler,
): (request: Request) => Promise<Response> {
  return async (request) => {
    const origin = request.headers.get("Origin");
    const response = await respond(request, origin, handler);
    corsHeaders(origin).forEach((value, name) =>
      response.headers.set(name, value)
    );
    return response;
  };
}

async function respond(
  request: Request,
  origin: string | null,
  handler: Handler,
): Promise<Response> {
  try {
    if (request.method === "OPTIONS") {
      assertPreflightAllowed(origin);
      return new Response(null, { status: NO_CONTENT });
    }
    return await handler(request);
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status >= 500) console.error(apiError.code, apiError.cause);
    return jsonResponse(apiError.toBody(), apiError.status);
  }
}
