import { GROUP } from "../groups";
import type { GroupId } from "../groups";
import { QUICK } from "../metrics";
import type { Slice, SliceFactory } from "../shell/types";
import { createLevel } from "./level";
import { levelName, settingsView } from "./view";
import type { Command, Page } from "./view";

const PAGES: ReadonlySet<string> = new Set(["wcag", "improve", "agents"]);
const COMMAND_LIST: readonly Command[] = ["init", "check", "verify"];
const COMMANDS: ReadonlySet<string> = new Set(COMMAND_LIST);

const isPage = (value: string | undefined): value is Exclude<Page, "main"> =>
  value !== undefined && PAGES.has(value);

const isCommand = (value: string | undefined): value is Command =>
  value !== undefined && COMMANDS.has(value);

const isGroup = (value: string | undefined): value is GroupId =>
  value !== undefined && Object.hasOwn(GROUP, value);

const shellQuote = (text: string): string =>
  `'${text.replaceAll("'", String.raw`'\''`)}'`;

const settingsSlice: SliceFactory = (ctx): Slice => {
  const { instance } = ctx;
  let page: Page = "main";
  let pressTimer = 0;
  const level = createLevel(
    () => ctx.panel()?.querySelector<HTMLElement>(".s-chip") ?? null
  );

  const copiedOf = (command: Command): boolean =>
    ctx.copied(`settings:${command}`);

  const commandOf = (command: Command): string => {
    if (command === "init") {
      return "npx pomitka init";
    }

    const flag = instance.level() === "aaa" ? " --level aaa" : "";

    return `npx pomitka ${command} ${shellQuote(location.href)}${flag}`;
  };

  const instant = (): void => {
    if (ctx.keyed()) {
      ctx.still();
    }
  };

  const go = (next: Page): void => {
    const from = page;

    page = next;
    ctx.focusSoon(next === "main" ? `settings:${from}` : "settings:back");
  };

  const paint = (): boolean => {
    const view = ctx.view();
    const copied =
      page === "agents" ? COMMAND_LIST.map(copiedOf).join(",") : "";
    const sig = `${page}|${instance.level()}|${view.rings}|${view.theme}|${[...view.off].join(",")}|${copied}`;
    let held: readonly Element[] = [];

    const changed = ctx.region("panel", sig, () => {
      held = level.hold();

      return [
        settingsView({
          copied: copiedOf,
          level: instance.level(),
          locked: ctx.levelLocked,
          off: view.off,
          page,
          rings: view.rings,
          theme: view.theme,
          version: instance.version,
        }),
      ];
    });

    level.play(held);

    return changed;
  };

  return {
    actions: {
      back: () => {
        go("main");
        ctx.schedule();
      },
      cli: (node) => {
        const { command } = node.dataset;

        if (isCommand(command)) {
          ctx.copy(commandOf(command), `settings:${command}`);
        }
      },
      group: (node) => {
        const { group } = node.dataset;

        if (!isGroup(group)) {
          return;
        }

        const off = new Set(ctx.view().off);

        if (!off.delete(group)) {
          off.add(group);
        }

        instant();
        ctx.setView({ off });
      },
      hide: () => {
        ctx.hide();
      },
      level: () => {
        if (ctx.levelLocked) {
          return;
        }

        const from = instance.level();
        const to = from === "aaa" ? "aa" : "aaa";

        if (ctx.keyed()) {
          level.skip();
        } else {
          level.grab(levelName(from), to === "aaa");
        }

        instance.setLevel(to);
        ctx.announce(`WCAG level ${levelName(to)}`);
        ctx.schedule();
      },
      page: (node) => {
        const { page: next } = node.dataset;

        if (isPage(next)) {
          go(next);
          ctx.schedule();
        }
      },
      rings: () => {
        instant();
        ctx.setView({ rings: !ctx.view().rings });
      },
      theme: () => {
        ctx.setView({ theme: ctx.view().theme === "light" ? "dark" : "light" });
      },
    },
    destroy: () => {
      clearTimeout(pressTimer);
    },
    id: "settings",
    key: (event, node) => {
      if (event.key === "ArrowRight" && isPage(node.dataset.page)) {
        go(node.dataset.page);
        ctx.schedule();

        return true;
      }

      if (event.key === "ArrowLeft" && page !== "main") {
        go("main");
        ctx.schedule();

        return true;
      }

      if (
        (event.key === "Enter" || event.key === " ") &&
        !event.repeat &&
        node.dataset.act === "settings:level" &&
        !ctx.levelLocked
      ) {
        clearTimeout(pressTimer);
        node.dataset.pressed = "";

        pressTimer = window.setTimeout(() => {
          delete node.dataset.pressed;
        }, QUICK);
      }

      return false;
    },
    opened: (next) => {
      if (next === "settings") {
        page = "main";
      }
    },
    paint,
  };
};

export { settingsSlice };
