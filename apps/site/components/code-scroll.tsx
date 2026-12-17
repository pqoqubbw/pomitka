"use client";

import { ScrollArea } from "@base-ui/react/scroll-area";
import type { ComponentProps } from "react";

const CodeScroll = (props: ComponentProps<"pre">) => (
  <ScrollArea.Root className="code-scroll">
    <ScrollArea.Viewport className="code-viewport">
      <ScrollArea.Content>
        <pre {...props} />
      </ScrollArea.Content>
    </ScrollArea.Viewport>
  </ScrollArea.Root>
);

export { CodeScroll };
