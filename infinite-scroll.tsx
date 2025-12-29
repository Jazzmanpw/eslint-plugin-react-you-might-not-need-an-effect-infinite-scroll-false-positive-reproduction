import {useEffect, useState} from 'react';

// Simulating useInfiniteQuery hook - returns functions that internally reference the options
function useInfiniteQuery(options: {
  queryKey: unknown[];
  queryFn: () => Promise<unknown>;
}) {
  return {
    data: {pages: [], length: 10} as {pages: unknown[]; length: number} | undefined,
    hasNextPage: true,
    isFetchingNextPage: false,
    fetchNextPage: async () => {
      // Uses options internally
      console.log(options.queryKey);
    },
  };
}

// Simulating Route.useSearch() - returns data that's not from useState
function useRouteSearch() {
  return {month: '2024-01', period: 'Q1'};
}

type Props = {
  action: 'publish' | 'unpublish';
};

/**
 * This reproduces the false positive where:
 * - A prop (`action`) is passed to useInfiniteQuery
 * - Local state (`sortOrder`) is also passed to useInfiniteQuery
 * - Route data (`month`) is passed to useInfiniteQuery (triggers no-pass-data-to-parent)
 * - fetchNextPage traces upstream and finds the prop and state
 * - shouldFetchNextPage traces upstream and finds the state
 */
export default function InfiniteScrollWithProp({action}: Props) {
  // Route search params - not useState, not prop, not ref, not constant = "data"
  const {month} = useRouteSearch();

  // Local state used in query - this makes shouldFetchNextPage "trace" to state
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const {data, isFetchingNextPage, hasNextPage, fetchNextPage} = useInfiniteQuery({
    queryKey: ['employees', action, sortOrder, month], // includes prop, state, AND "data"!
    queryFn: async () => ({data: []}),
  });

  // Simulating virtualizer's last rendered item
  const lastRenderedItem = {index: 9};

  // This derives from query data which derives from state
  const shouldFetchNextPage =
    data &&
    lastRenderedItem &&
    lastRenderedItem.index >= data.length - 1 &&
    hasNextPage &&
    !isFetchingNextPage;

  // Expected warnings (all false positives):
  // Line ~58: no-event-handler (shouldFetchNextPage traces to sortOrder state)
  // Line ~59: no-pass-live-state-to-parent (fetchNextPage traces to sortOrder state)
  // Line ~59: no-pass-data-to-parent (fetchNextPage traces to month from useRouteSearch)
  useEffect(() => {
    if (shouldFetchNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, shouldFetchNextPage]);

  return (
    <div>
      <button onClick={() => setSortOrder(s => s === 'asc' ? 'desc' : 'asc')}>
        Toggle sort
      </button>
    </div>
  );
}
