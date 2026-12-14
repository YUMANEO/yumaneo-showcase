// Extrait du dépôt privé yumaneo-backend : supabase/functions/_shared/services/geocoding/geocodingService/geocodingService.test.ts

import { assertEquals, assertRejects } from "@std/assert";
import { API_ERRORS } from "@/errors/apiError.ts";
import { toApiError } from "@/errors/toApiError.ts";
import type {
  Geocoder,
  GeocoderResult,
} from "@/services/geocoding/geocoder.ts";
import { suggestAddresses } from "@/services/geocoding/geocodingService/geocodingService.ts";

const MAX_SUGGESTIONS = 5;
const LYON_QUERY = "12 rue de Marseille Lyon";

function lyon7Result(houseNumber: number): GeocoderResult {
  return {
    label: `${houseNumber} Rue de Marseille 69007 Lyon`,
    city: "Lyon",
    district: "Lyon 7e Arrondissement",
    postalCode: "69007",
    lat: 45.753693,
    lng: 4.841459,
    score: 0.97,
    type: "housenumber",
  };
}

function lyon7Suggestion(houseNumber: number) {
  return {
    label: `${houseNumber} Rue de Marseille 69007 Lyon`,
    ville: "Lyon 7e",
    lat: 45.753693,
    lng: 4.841459,
  };
}

type SearchCall = { query: string; options: { limit: number } };

function fakeGeocoder(
  results: GeocoderResult[],
  searchCalls: SearchCall[] = [],
): Geocoder {
  return {
    search: (query, options) => {
      searchCalls.push({ query, options });
      return Promise.resolve(results);
    },
  };
}

function failingGeocoder(failure: Error): Geocoder {
  return { search: () => Promise.reject(failure) };
}

// L'appel lui-même est l'exigence : la Géoplateforme limite le débit, on ne lui demande pas plus de 5 résultats.
Deno.test("le fournisseur est interrogé avec le texte saisi et 5 résultats au plus", async () => {
  const searchCalls: SearchCall[] = [];
  const recordingGeocoder = fakeGeocoder([lyon7Result(12)], searchCalls);

  await suggestAddresses(recordingGeocoder, LYON_QUERY);

  assertEquals(searchCalls, [
    { query: LYON_QUERY, options: { limit: MAX_SUGGESTIONS } },
  ]);
});

Deno.test("les résultats du fournisseur sortent en suggestions", async () => {
  const geocoderWithOneResult = fakeGeocoder([lyon7Result(12)]);

  const lyon7Suggestions = await suggestAddresses(
    geocoderWithOneResult,
    LYON_QUERY,
  );

  assertEquals(lyon7Suggestions, { suggestions: [lyon7Suggestion(12)] });
});

Deno.test("jamais plus de 5 suggestions, même si le fournisseur en rend 7", async () => {
  const sevenResults = [1, 2, 3, 4, 5, 6, 7].map(lyon7Result);
  const geocoderWithSevenResults = fakeGeocoder(sevenResults);

  const firstFiveSuggestions = await suggestAddresses(
    geocoderWithSevenResults,
    LYON_QUERY,
  );

  assertEquals(firstFiveSuggestions, {
    suggestions: [1, 2, 3, 4, 5].map(lyon7Suggestion),
  });
});

Deno.test("aucune adresse trouvée donne une liste vide, pas une erreur", async () => {
  const geocoderWithoutResults = fakeGeocoder([]);

  const noSuggestions = await suggestAddresses(
    geocoderWithoutResults,
    "zzqqxxwwyy",
  );

  assertEquals(noSuggestions, { suggestions: [] });
});

const providerFailures = [
  {
    label: "une erreur réseau",
    failure: new TypeError("error sending request"),
  },
  {
    label: "une réponse HTTP 503",
    failure: new Error("Géoplateforme HTTP 503 Service Unavailable"),
  },
];

for (const { label, failure } of providerFailures) {
  Deno.test(`un fournisseur en panne (${label}) sort INTERNAL_ERROR sans détail interne`, async () => {
    const geocoderInFailure = failingGeocoder(failure);

    const providerError = await assertRejects(() =>
      suggestAddresses(geocoderInFailure, LYON_QUERY)
    );

    assertEquals(toApiError(providerError).toBody(), {
      code: "INTERNAL_ERROR",
      message: API_ERRORS.INTERNAL_ERROR.message,
    });
  });
}
