type RecordedCall = { table: string; method: string; args: unknown[] };

const CHAINABLE_METHODS = ["select", "eq", "in", "gte", "order", "limit", "neq", "is", "not"];

export function createSupabaseQueryMock() {
  const tableResults = new Map<string, unknown>();
  const recordedCalls: RecordedCall[] = [];

  function from(table: string) {
    const query: Record<string, unknown> = {};
    for (const method of CHAINABLE_METHODS) {
      query[method] = (...args: unknown[]) => {
        recordedCalls.push({ table, method, args });
        return query;
      };
    }
    query.maybeSingle = async () => {
      const rows = tableResults.get(table);
      return { data: Array.isArray(rows) ? (rows[0] ?? null) : (rows ?? null), error: null };
    };
    query.then = (resolve: (value: unknown) => unknown) =>
      resolve({ data: tableResults.get(table) ?? [], error: null });
    return query;
  }

  return {
    from,
    setTable: (table: string, rows: unknown) => tableResults.set(table, rows),
    reset: () => {
      tableResults.clear();
      recordedCalls.length = 0;
    },
    callsFor: (table: string, method: string) =>
      recordedCalls.filter((call) => call.table === table && call.method === method),
  };
}
