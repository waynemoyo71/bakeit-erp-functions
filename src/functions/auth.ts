import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { getAuth } from "../utils/firebase";

export async function login(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return {
        status: 400,
        body: JSON.stringify({ error: "Email and password required" }),
        headers: { "Content-Type": "application/json" },
      };
    }

    const auth = getAuth();
    const user = await auth.getUserByEmail(email.trim());
    const role = email.includes("admin") ? "admin" : email.includes("manager") ? "manager" : "staff";

    const token = await auth.createCustomToken(user.uid);

    context.log(`Login successful for user: ${email}`);

    return {
      status: 200,
      body: JSON.stringify({
        user: {
          uid: user.uid,
          email: user.email,
          role,
        },
        token,
      }),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Login error: ${error}`);
    return {
      status: 401,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Login failed" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

app.http("login", {
  methods: ["POST"],
  authLevel: "anonymous",
  handler: login,
});
