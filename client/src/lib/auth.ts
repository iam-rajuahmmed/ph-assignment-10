import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ecopulse_waste";

const globalForMongo = globalThis as unknown as {
  _mongoClient?: MongoClient;
};

function getMongoDb() {
  if (!globalForMongo._mongoClient) {
    globalForMongo._mongoClient = new MongoClient(mongoUri);
  }
  return globalForMongo._mongoClient.db();
}

const db = getMongoDb();

const googleEnabled =
  Boolean(process.env.GOOGLE_CLIENT_ID) &&
  Boolean(process.env.GOOGLE_CLIENT_SECRET) &&
  !process.env.GOOGLE_CLIENT_ID?.startsWith("your_");

const vercelOrigins = [
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_URL,
]
  .filter((host): host is string => Boolean(host))
  .map((host) => `https://${host}`);

const vercelUrl = vercelOrigins[0] || "";

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client: globalForMongo._mongoClient,
  }),
  secret: process.env.BETTER_AUTH_SECRET || "ecopulse-dev-secret-change-in-production-32chars",
  baseURL:
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    vercelUrl ||
    "http://localhost:3000",
  trustedOrigins: Array.from(
    new Set(
      [
        process.env.BETTER_AUTH_URL || "",
        process.env.NEXT_PUBLIC_APP_URL || "",
        ...vercelOrigins,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
      ].filter(Boolean)
    )
  ),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  ...(googleEnabled
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
        defaultValue: "",
        input: true,
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        // Public signup cannot set role; always defaults to customer
        input: false,
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        expirationTime: "7d",
        definePayload: ({ user }) => ({
          sub: user.id,
          email: user.email,
          name: user.name,
          role: (user as { role?: string }).role || "customer",
        }),
      },
    }),
    nextCookies(),
  ],
});
