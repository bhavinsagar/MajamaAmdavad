"use client";

import { useEffect } from "react";
import { trackViewItemList } from "@/lib/analytics";

export function ProductListTracker({
  listName,
  items,
}: {
  listName: string;
  items: { id: string; name: string; price: number }[];
}) {
  useEffect(() => {
    trackViewItemList(listName, items);
    // Fire once per mount for the given list name.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listName]);

  return null;
}
