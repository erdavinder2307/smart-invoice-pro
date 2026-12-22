/** Everything past its due date: all the age brackets except "current". */
export const overdueTotal = (agingBuckets) =>
  Object.entries(agingBuckets).reduce((sum, [bracket, { total }]) => (bracket === 'current' ? sum : sum + total), 0);
