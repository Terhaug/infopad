"use client";

import { createAuthClient } from "better-auth/react";

/** Browser side of Better Auth: Google sign-in and sign-out. Same origin as the app. */
export const authClient = createAuthClient();
