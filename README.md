# False Positive: eslint-plugin-react-you-might-not-need-an-effect v0.8.2

Minimal reproduction for false positive warnings on the standard TanStack Query infinite scroll pattern.

## Quick Start

```bash
npm install
npm run lint
```

## Expected Output

```
infinite-scroll.tsx
  64:9   warning  no-event-handler
  65:12  warning  no-pass-live-state-to-parent
  65:12  warning  no-pass-data-to-parent
```

## The Pattern

This is the [official TanStack Query infinite scroll pattern](https://github.com/TanStack/query/blob/0a1e3e0e05e7a9a89e875682e6ccf14e2010bb96/examples/react/load-more-infinite-scroll/src/pages/index.tsx#L22-L56):

```tsx
useEffect(() => {
  if (shouldFetchNextPage) {
    fetchNextPage();
  }
}, [fetchNextPage, shouldFetchNextPage]);
```

This pattern is used when:

- Virtualizing a long list with `@tanstack/react-virtual`
- Triggering pagination based on scroll position with `react-intersection-observer`
- Any "fetch more when X condition is met" scenario

## Why These Are False Positives

The plugin traces `fetchNextPage` upstream through the `useInfiniteQuery` call and finds:

1. **State** (`sortOrder` from `useState`) → triggers `no-event-handler` and `no-pass-live-state-to-parent`
2. **"Data"** (`month` from custom hook) → triggers `no-pass-data-to-parent`

But `fetchNextPage` is **not** passing state or data to a parent — it's an imperative pagination function returned by TanStack Query. The state/data are query keys that determine **which** data to fetch, not data being **passed to** a parent.

### The Actual Data Flow

```
Component (action prop)
  ├─ useState(sortOrder)
  ├─ useRouteSearch() → month
  │
  └─ useInfiniteQuery({ queryKey: [action, sortOrder, month] })
       │
       ├─ data (flows DOWN to component) ✓
       ├─ hasNextPage (flows DOWN to component) ✓
       └─ fetchNextPage (imperative function, doesn't "pass" anything UP)
                │
                └─ Called in useEffect to trigger next page fetch
```

The state and data flow **into** the query as keys, and data flows **out** to the component. `fetchNextPage()` is an imperative trigger that doesn't pass state/data anywhere — it triggers an internal state machine in TanStack Query.

## Suggested Fix

The plugin should not trace through custom hook return values to their input arguments. When `fetchNextPage` is returned from `useInfiniteQuery`, the fact that query keys included state/props/data is irrelevant - calling `fetchNextPage()` doesn't "pass" that data to a parent.

Possible approaches:

1. Stop upstream tracing at custom hook boundaries
2. Recognize that functions returned from hooks are not "prop callbacks"
3. Add special handling for known patterns (useInfiniteQuery, useMutation, etc.)

## References

- [TanStack Query Infinite Queries Guide](https://tanstack.com/query/latest/docs/react/guides/infinite-queries)
- [Official Load More Example](https://github.com/tanstack/query/tree/main/examples/react/load-more-infinite-scroll)
- [React Virtual](https://tanstack.com/virtual/latest)
