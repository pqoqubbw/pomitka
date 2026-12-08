import "../core/lang";
import { CLI_RULES } from "../rules/cli";
import { whenReady } from "./boot";
import { bootCli } from "./cli-boot";
import type { Cli, Injected } from "./cli-boot";

const CLI_KEY = Symbol.for("pomitka.cli");

const SCOPE: typeof globalThis & {
  __POMITKA__?: Injected;
  [CLI_KEY]?: Cli;
} = globalThis;

const injected = SCOPE.__POMITKA__ ?? {};

Reflect.deleteProperty(SCOPE, "__POMITKA__");

const boot = (): void => {
  SCOPE[CLI_KEY] ??= bootCli(injected, CLI_RULES);
};

whenReady(boot);
