import "server-only"

import { betterAuth } from "better-auth"
import type { BetterAuthOptions } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { nextCookies } from "better-auth/next-js"
import { anonymous } from "better-auth/plugins"

import { withAvatarDefaults } from "@/lib/avatar"
import { db } from "@/lib/db/client"
import { mergeGuestInto } from "@/lib/db/merge-guest"
import * as schema from "@/lib/db/schema"

function credentials(prefix: string) {
  const clientId = process.env[`${prefix}_CLIENT_ID`]
  const clientSecret = process.env[`${prefix}_CLIENT_SECRET`]
  return clientId && clientSecret ? { clientId, clientSecret } : undefined
}

const google = credentials("GOOGLE")
const github = credentials("GITHUB")
const microsoft = credentials("MICROSOFT")
const atlassian = credentials("ATLASSIAN")
const database = drizzleAdapter(db, { provider: "pg", schema })

const socialProviders = {
  ...(google && { google }),
  ...(github && { github }),
  ...(microsoft && { microsoft }),
  ...(atlassian && { atlassian: { ...atlassian, scope: ["read:me"] } }),
}

export type SocialProvider = "google" | "github" | "microsoft" | "atlassian"

export const configuredProviders = Object.keys(
  socialProviders,
) as SocialProvider[]

const authOptions = {
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: {
    allowedHosts: [
      "poker.notjustweb.com",
      "poker-desk-pi.vercel.app",
      "localhost:3000",
      ...(process.env.BETTER_AUTH_URL
        ? [new URL(process.env.BETTER_AUTH_URL).host]
        : []),
      ...(process.env.VERCEL_URL ? [process.env.VERCEL_URL] : []),
      ...(process.env.VERCEL_BRANCH_URL ? [process.env.VERCEL_BRANCH_URL] : []),
    ],
  },
  database,
  advanced: { database: { generateId: () => crypto.randomUUID() } },
  // ponytail: per-instance memory limit, move to shared storage if guest sign-ins are abused
  rateLimit: {
    customRules: { "/sign-in/anonymous": { window: 60, max: 30 } },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // ponytail: no email provider yet, reset links are only logged outside production
    sendResetPassword: async ({ user, url }) => {
      if (process.env.VERCEL_ENV === "production") {
        console.info("Password reset requested")
      } else {
        console.info("Password reset requested", { email: user.email, url })
      }
    },
  },
  socialProviders,
  onAPIError: { errorURL: "/sign-in" },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: google ? ["google"] : [],
    },
  },
  user: {
    additionalFields: {
      avatarSeed: { type: "string", required: false, input: false },
      avatarStyle: { type: "string", required: false, input: false },
      avatarOptions: { type: "json", required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({ data: withAvatarDefaults(user) }),
      },
    },
  },
  plugins: [
    anonymous({
      onLinkAccount: ({ anonymousUser, newUser }) =>
        mergeGuestInto(anonymousUser.user, newUser.user.id),
    }),
    nextCookies(),
  ],
} satisfies BetterAuthOptions

export const auth = betterAuth(authOptions)

const callbackDatabase: typeof database = (options) => {
  const adapter = database(options)
  return {
    ...adapter,
    create: async (args) => {
      try {
        return await adapter.create(args)
      } catch {
        throw new Error("Account database operation failed")
      }
    },
    update: async (args) => {
      try {
        return await adapter.update(args)
      } catch {
        throw new Error("Account database operation failed")
      }
    },
  }
}

export const atlassianCallbackAuth = betterAuth({
  ...authOptions,
  database: callbackDatabase,
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: [...(google ? ["google" as const] : []), "atlassian"],
      disableImplicitLinking: true,
    },
  },
})

export type Session = typeof auth.$Infer.Session
