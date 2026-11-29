import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/access/auth";

/** Better Auth endpoints (Google sign-in, callback, session, sign-out). Public: needed to log in. */
export const GET = (request: Request) => toNextJsHandler(auth()).GET(request);
export const POST = (request: Request) => toNextJsHandler(auth()).POST(request);
