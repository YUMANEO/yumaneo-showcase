// Extrait du dépôt privé yumaneo-backend : supabase/functions/_shared/http/requireUser/requireUser.ts

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { ApiError } from "@/errors/apiError.ts";

export type UserAuth = Pick<SupabaseClient["auth"], "getUser">;

// Headers retire les blancs de fin : « Bearer » sans jeton arrive sans espace.
const BEARER_TOKEN = /^Bearer\s*(\S*)$/i;
const SERVER_ERROR_STATUS = 500;

// La clé anon passe la passerelle (verify_jwt) mais ne porte aucun utilisateur : getUser la refuse
// en 403 `bad_jwt`. Une panne d'Auth (statut 0 ou 5xx) n'est pas une absence de session.
export async function requireUser(
  request: Request,
  auth: UserAuth,
): Promise<User> {
  const jwt = BEARER_TOKEN.exec(request.headers.get("Authorization") ?? "")
    ?.[1];
  if (!jwt) throw new ApiError("UNAUTHENTICATED");

  const { data, error } = await auth.getUser(jwt);
  if (error && isAuthOutage(error.status)) {
    throw new ApiError("INTERNAL_ERROR", { cause: error });
  }
  if (!data.user) throw new ApiError("UNAUTHENTICATED");
  return data.user;
}

function isAuthOutage(status: number | undefined): boolean {
  return status === undefined || status === 0 ||
    status >= SERVER_ERROR_STATUS;
}
