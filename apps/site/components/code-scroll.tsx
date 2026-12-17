"use client";

import { ScrollArea } from "@base-ui/react/scroll-area";
import type { ComponentProps } from "react";

const CodeScroll = (props: ComponentProps<"pre">) => (
  <ScrollArea.Root className="min-w-0 flex-auto in-data-solo:mr-1.5">
    <ScrollArea.Viewport>
      <ScrollArea.Content>
        <pre
          {...props}
          className="px-[12.5px] font-mono text-13 tracking-0 whitespace-pre text-fg in-data-solo:pr-1.5 in-data-[solo=one]:py-2.5"
        />
      </ScrollArea.Content>
    </ScrollArea.Viewport>
  </ScrollArea.Root>
);

export { CodeScroll };
