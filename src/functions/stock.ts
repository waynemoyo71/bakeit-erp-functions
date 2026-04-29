import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { getFirestore } from "../utils/firebase";
import { StockItem } from "../utils/types";
import { generateReport } from "./reports";

const LOW_STOCK = 5;

export async function addStock(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const { itemName, quantity, warehouse, user } = await request.json();

    if (!itemName || !quantity || !warehouse) {
      return {
        status: 400,
        body: JSON.stringify({ error: "Missing required fields: itemName, quantity, warehouse" }),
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

    const docRef = await db.collection(`warehouses/${warehouse}/stock`).add({
      name: itemName.trim(),
      quantity: q,
      warehouse,
      createdBy: user || "system",
      timestamp: new Date().toISOString(),
    });

    await generateReport("STOCK_ADD", itemName, q, warehouse, user, context);

    context.log(`Stock added: ${itemName} x ${q} to ${warehouse}`);

    return {
      status: 201,
      body: JSON.stringify({ id: docRef.id, message: "Stock added successfully" }),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Add stock error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to add stock" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

export async function updateStock(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const { id, quantity, warehouse } = await request.json();

    if (!id || !warehouse || typeof quantity !== "number" || quantity < 0) {
      return {
        status: 400,
        body: JSON.stringify({ error: "Invalid input: id, warehouse required; quantity must be >= 0" }),
        headers: { "Content-Type": "application/json" },
      };
    }

    const db = getFirestore();
    await db.doc(`warehouses/${warehouse}/stock/${id}`).update({ quantity });

    context.log(`Stock updated: ${id} in ${warehouse} to quantity ${quantity}`);

    return {
      status: 200,
      body: JSON.stringify({ message: "Stock updated successfully" }),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Update stock error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to update stock" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

export async function receiveStock(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const { id, quantity, warehouse, itemName, user } = await request.json();

    if (!id || !quantity || !warehouse) {
      return {
        status: 400,
        body: JSON.stringify({ error: "Missing required fields: id, quantity, warehouse" }),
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

    const doc = await db.doc(`warehouses/${warehouse}/stock/${id}`).get();
    if (!doc.exists) {
      return {
        status: 404,
        body: JSON.stringify({ error: "Stock item not found" }),
        headers: { "Content-Type": "application/json" },
      };
    }

    const currentQty = doc.data()?.quantity || 0;
    const newQty = currentQty + q;

    await db.doc(`warehouses/${warehouse}/stock/${id}`).update({ quantity: newQty });
    await generateReport("RECEIVE", itemName || "Unknown", q, warehouse, user, context);

    context.log(`Stock received: ${itemName} x ${q} in ${warehouse}`);

    return {
      status: 200,
      body: JSON.stringify({ message: "Stock received", newQuantity: newQty }),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Receive stock error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to receive stock" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

export async function dispatchStock(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const { id, quantity, warehouse, itemName, user } = await request.json();

    if (!id || !quantity || !warehouse) {
      return {
        status: 400,
        body: JSON.stringify({ error: "Missing required fields: id, quantity, warehouse" }),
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

    const doc = await db.doc(`warehouses/${warehouse}/stock/${id}`).get();
    if (!doc.exists) {
      return {
        status: 404,
        body: JSON.stringify({ error: "Stock item not found" }),
        headers: { "Content-Type": "application/json" },
      };
    }

    const currentQty = doc.data()?.quantity || 0;

    if (currentQty < q) {
      return {
        status: 400,
        body: JSON.stringify({ error: `Insufficient stock. Available: ${currentQty}` }),
        headers: { "Content-Type": "application/json" },
      };
    }

    const newQty = currentQty - q;
    await db.doc(`warehouses/${warehouse}/stock/${id}`).update({ quantity: newQty });
    await generateReport("DISPATCH", itemName || "Unknown", q, warehouse, user, context);

    context.log(`Stock dispatched: ${itemName} x ${q} from ${warehouse}`);

    return {
      status: 200,
      body: JSON.stringify({ message: "Stock dispatched", newQuantity: newQty }),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Dispatch stock error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to dispatch stock" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

export async function getStock(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const warehouse = request.query.get("warehouse") || "MAIN";

    const db = getFirestore();
    const snapshot = await db.collection(`warehouses/${warehouse}/stock`).get();
    const items: StockItem[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    } as StockItem));

    // Check for low stock
    const lowStockItems = items.filter(item => item.quantity <= LOW_STOCK);
    if (lowStockItems.length > 0) {
      context.warn(`Low stock alert: ${lowStockItems.map(i => i.name).join(", ")}`);
    }

    context.log(`Retrieved ${items.length} stock items from ${warehouse}`);

    return {
      status: 200,
      body: JSON.stringify(items),
      headers: { "Content-Type": "application/json" },
    };
  } catch (error) {
    context.error(`Get stock error: ${error}`);
    return {
      status: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : "Failed to fetch stock" }),
      headers: { "Content-Type": "application/json" },
    };
  }
}

app.http("addStock", {
  methods: ["POST"],
  authLevel: "function",
  handler: addStock,
});

app.http("updateStock", {
  methods: ["PUT"],
  authLevel: "function",
  handler: updateStock,
});

app.http("receiveStock", {
  methods: ["POST"],
  authLevel: "function",
  handler: receiveStock,
});

app.http("dispatchStock", {
  methods: ["POST"],
  authLevel: "function",
  handler: dispatchStock,
});

app.http("getStock", {
  methods: ["GET"],
  authLevel: "function",
  handler: getStock,
});
