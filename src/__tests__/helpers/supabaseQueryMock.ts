type RecordedCall = { table: string; method: string; args: unknown[] };

const CHAINABLE_METHODS = [
  "select",
  "eq",
  "in",
  "gte",
  "lt",
  "order",
  "limit",
  "range",
  "overrideTypes",
  "neq",
  "is",
  "not",
  "update",
  "insert",
  "upsert",
  "delete",
];

export function createSupabaseQueryMock() {
  const tableResults = new Map<string, unknown>();
  const tableErrors = new Map<string, string>();
  const tableCounts = new Map<string, number>();
  const recordedCalls: RecordedCall[] = [];

  function from(table: string) {
    const query: Record<string, unknown> = {};
    const firstRow = () => {
      const rows = tableResults.get(table);
      return Array.isArray(rows) ? (rows[0] ?? null) : (rows ?? null);
    };
    const error = () => {
      const message = tableErrors.get(table);
      return message ? { message } : null;
    };

    for (const method of CHAINABLE_METHODS) {
      query[method] = (...args: unknown[]) => {
        recordedCalls.push({ table, method, args });
        return query;
      };
    }
    query.maybeSingle = async () => ({ data: firstRow(), error: error() });
    query.single = async () => ({ data: firstRow(), error: error() });
    query.then = (resolve: (value: unknown) => unknown) =>
      resolve({ data: tableResults.get(table) ?? [], error: error(), count: tableCounts.get(table) ?? null });
    return query;
  }

  return {
    from,
    setTable: (table: string, rows: unknown) => tableResults.set(table, rows),
    setCount: (table: string, count: number) => tableCounts.set(table, count),
    failTable: (table: string, message: string) => tableErrors.set(table, message),
    reset: () => {
      tableResults.clear();
      tableErrors.clear();
      tableCounts.clear();
      recordedCalls.length = 0;
    },
    callsFor: (table: string, method: string) =>
      recordedCalls.filter((call) => call.table === table && call.method === method),
  };
}
