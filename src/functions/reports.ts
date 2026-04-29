import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { getFirestore } from "../utils/firebase";
import { Report } from "../utils/types";

export async function generateReport(
  type: string,
  item: string,
  qty: number | string,
  warehouse: string,
  user: string | undefined,
  context: InvocationContext
): Promise<void> {
  try {
    const db = getFirestore();
    await db.collection("reports").add({
      type,
      item,
      qty: parseInt(String(qty), 10),
      warehouse,
      user: user || "system",
      date: new Date().toISOString(),
    });
  } catch (error) {
    context.error(`Generate report error: ${error}`);
  }
}

export async function getReports(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const warehouse = request.query.get("warehouse");
    const type = request.query.get("type");
    const limit = parseInt(request.query.get("limit") || "50", 10);

    const db = getFirestore();
    let query = db.collection("reports");

    if (warehouse) {
      query = query.where("warehouse", "==", warehouse);
    }

    if (type) {
      query = query.where("type", "==", type);
    }

    const snapshot = await query.orderBy("date", "desc").limit(limit).get();
    const reports: Report[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as Report));

    context.log(`Retrieved ${reports.length} reports`);

    return {
      status: 200,
      body: JSON.stringify(reports),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Get reports error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to fetch reports" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

export async function checkLowStock(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const warehouse = request.query.get("warehouse") || "MAIN";
    const threshold = parseInt(request.query.get("threshold") || "5", 10);

    const db = getFirestore();
    const snapshot = await db
      .collection(`warehouses/${warehouse}/stock`)
      .where("quantity", "<=", threshold)
      .get();

    const lowStockItems = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    context.log(`Found ${lowStockItems.length} low stock items in ${warehouse}`);

    return {
      status: 200,
      body: JSON.stringify(lowStockItems),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Check low stock error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to check low stock" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

app.http("getReports", {
  methods: ["GET"],
  authLevel: "function",
  handler: getReports,
});

app.http("checkLowStock", {
  methods: ["GET"],
  authLevel: "function",
  handler: checkLowStock,
});
