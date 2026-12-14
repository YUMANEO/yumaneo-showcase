// Extrait du dépôt privé yumaneo-frontend : src/lib/supabase.ts

import { createClient } from '@supabase/supabase-js'
import * as ExpoCrypto from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { AppState } from 'react-native'

import type { Database } from '@/types/database.types'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY manquent : copie .env.example en .env et remplis-les.',
  )
}

// Sans WebCrypto, absent de React Native, supabase-js tire le verifier PKCE avec Math.random et envoie un challenge « plain ».
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues: ExpoCrypto.getRandomValues,
      subtle: {
        digest: (algorithm: ExpoCrypto.CryptoDigestAlgorithm, data: BufferSource) =>
          ExpoCrypto.digest(algorithm, data),
      },
    },
  })
}

const secureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Google, Microsoft et le lien de réinitialisation reviennent avec un code à échanger, inutilisable sans la clé gardée ici.
    flowType: 'pkce',
  },
})

// Le rafraîchissement automatique du jeton ne tourne que quand l'app est au premier plan.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh()
  } else {
    supabase.auth.stopAutoRefresh()
  }
})
