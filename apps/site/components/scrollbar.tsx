"use client";

import { ScrollArea } from "@base-ui/react/scroll-area";

const Scrollbar = () => (
  <ScrollArea.Scrollbar className="flex p-0.5 opacity-0 transition-opacity data-hovering:opacity-100 data-scrolling:opacity-100 data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2">
    <ScrollArea.Thumb className="size-full rounded-[2px] bg-border-strong" />
  </ScrollArea.Scrollbar>
);

export { Scrollbar };
