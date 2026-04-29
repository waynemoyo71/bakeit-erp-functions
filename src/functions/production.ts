import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { getFirestore } from "../utils/firebase";
import { Production } from "../utils/types";
import { generateReport } from "./reports";

export async function recordProduction(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const { jobCard, plan, quantity, warehouse, user } = await request.json();

    if (!jobCard || !plan || !quantity || !warehouse) {
      return {
        status: 400,
        body: JSON.stringify({ error: "Missing required fields: jobCard, plan, quantity, warehouse" }),
        headers: { "Content-Type": "application/json" },
      };
    }

    const db = getFirestore();
    const q = parseInt(String(quantity), 10);

    if (!Number.isFinite(q) || q <= 0) {
      return {
        status: 400,
        body: JSON.stringify({ error: "Quantity must be a positive number" }),
        headers: { "Content-Type": "application/json" },
      };
    }

    const docRef = await db.collection(`warehouses/${warehouse}/production`).add({
      jobCard: jobCard.trim(),
      plan: plan.trim(),
      quantity: q,
      warehouse,
      user: user || "system",
      date: new Date().toISOString(),
    });

    await generateReport("PRODUCTION", jobCard, q, warehouse, user, context);

    context.log(`Production recorded: Job ${jobCard} - ${q} units`);

    return {
      status: 201,
      body: JSON.stringify({ id: docRef.id, message: "Production recorded successfully" }),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Record production error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to record production" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

export async function getProduction(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const warehouse = request.query.get("warehouse") || "MAIN";
    const limit = parseInt(request.query.get("limit") || "50", 10);

    const db = getFirestore();
    const snapshot = await db
      .collection(`warehouses/${warehouse}/production`)
      .orderBy("date", "desc")
      .limit(limit)
      .get();

    const productions: Production[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as Production));

    context.log(`Retrieved ${productions.length} production records from ${warehouse}`);

    return {
      status: 200,
      body: JSON.stringify(productions),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Get production error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to fetch production" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

app.http("recordProduction", {
  methods: ["POST"],
  authLevel: "function",
  handler: recordProduction,
});

app.http("getProduction", {
  methods: ["GET"],
  authLevel: "function",
  handler: getProduction,
});
