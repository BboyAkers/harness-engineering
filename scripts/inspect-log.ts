import { config } from "dotenv";

config({ path: ".dev.vars" });

import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!);

if (process.argv.includes("truncate")) {
  await sql`TRUNCATE event_log`;
  console.log("event_log truncated.");
  await sql.end();
  process.exit(0);
}

const rows = await sql<{ data: any }[]>`SELECT data FROM event_log ORDER BY seq`;
const events = rows.map((row) => row.data);

const byType: Record<string, number> = {};
for (const event of events) {
  byType[event.type] = (byType[event.type] ?? 0) + 1;
}

const reqByCall: Record<string, number> = {};
for (const event of events) {
  if (event.type === "tool.requested") {
    reqByCall[event.toolCallId] = (reqByCall[event.toolCallId] ?? 0) + 1;
  }
}
const duplicated = Object.entries(reqByCall).filter(([, count]) => count > 1);

console.log("total events:      ", events.length);
console.log("by type:           ", byType);
console.log("distinct tool calls:", Object.keys(reqByCall).length);
console.log("DUPLICATED calls:  ", duplicated.length, duplicated);
console.log("completed:         ", byType["workflow.completed"] ?? 0);

await sql.end();
