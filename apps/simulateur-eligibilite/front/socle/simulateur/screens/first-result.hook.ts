import { useEffect, useState } from "react";
import type {
  FirstResult,
  FirstResultOrPromiseThatNeverRejects,
} from "../../model.types";

export function useLoaded(
  result: FirstResultOrPromiseThatNeverRejects,
): FirstResult | null {
  const [loaded, setLoaded] = useState<{
    from: FirstResultOrPromiseThatNeverRejects;
    value: FirstResult;
  }>();
  useEffect(() => {
    if (!(result instanceof Promise)) return;
    let live = true;
    result.then((value) => live && setLoaded({ from: result, value }));
    return () => {
      live = false;
    };
  }, [result]);
  if (!(result instanceof Promise)) return result;
  return loaded?.from === result ? loaded.value : null;
}
