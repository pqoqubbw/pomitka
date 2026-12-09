const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/u;
const CONSTANT_CASE = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/u;
const UTILITY =
  /^(?:(?:\[[^\]]+\]|[\w*-]+(?:-\[[^\]]+\])?):)*!?-?(?:\[[^\]]+:[^\]]+\]|(?:flex|grid|block|inline|hidden|contents|sr-only|absolute|relative|sticky|p[xytrbl]?|m[xytrbl]?|gap|size|w|h|min|max|text|font|bg|rounded|shadow|inset|col|row|items|justify|self|overflow|overscroll|cursor|opacity|z|top|left|right|bottom|whitespace|shrink|grow|group|decoration|underline)(?:-\S*)?)$/u;
const INLINE_SEGMENT_CONFIG = new Set([
  "config",
  "dynamic",
  "dynamicParams",
  "fetchCache",
  "maxDuration",
  "preferredRegion",
  "revalidate",
  "runtime",
]);
const NEXT_EXPORTS = new Set([
  "config",
  "dynamic",
  "dynamicParams",
  "experimental_ppr",
  "fetchCache",
  "maxDuration",
  "metadata",
  "preferredRegion",
  "revalidate",
  "runtime",
  "viewport",
]);

const unwrap = (node) =>
  node &&
  (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression")
    ? unwrap(node.expression)
    : node;

const isScalar = (node) => {
  const value = unwrap(node);

  if (!value) {
    return false;
  }

  if (value.type === "Literal") {
    return value.value !== null || value.regex !== undefined;
  }

  if (value.type === "TemplateLiteral") {
    return value.expressions.length === 0;
  }

  return value.type === "UnaryExpression" && isScalar(value.argument);
};

const isLiteralData = (node) => {
  const value = unwrap(node);

  if (!value) {
    return false;
  }

  if (isScalar(value)) {
    return true;
  }

  if (value.type === "ArrayExpression") {
    return value.elements.every((element) => element && isLiteralData(element));
  }

  if (value.type === "ObjectExpression") {
    return value.properties.every(
      (property) =>
        property.type === "Property" && isLiteralData(property.value)
    );
  }

  return false;
};

const isEmptyLiteral = (value) =>
  (value.type === "ArrayExpression" && value.elements.length === 0) ||
  (value.type === "ObjectExpression" && value.properties.length === 0);

const isConstant = (node) => {
  const value = unwrap(node);

  if (!value || isEmptyLiteral(value)) {
    return false;
  }

  if (
    value.type === "NewExpression" &&
    value.callee.type === "Identifier" &&
    ["Map", "Set"].includes(value.callee.name)
  ) {
    return value.arguments.length === 1 && isLiteralData(value.arguments[0]);
  }

  return isLiteralData(value);
};

const stringOf = (node) => {
  const value = unwrap(node);

  if (value?.type === "Literal" && typeof value.value === "string") {
    return value.value;
  }

  if (value?.type === "TemplateLiteral" && value.expressions.length === 0) {
    return value.quasis[0].value.cooked;
  }

  return null;
};

const looksLikeClasses = (text) => {
  const tokens = text.trim().split(/\s+/u);

  return (
    tokens.length > 0 &&
    tokens.filter((token) => UTILITY.test(token)).length >=
      Math.ceil(tokens.length / 2)
  );
};

const holdsClasses = (node) => {
  const value = unwrap(node);

  if (!value) {
    return false;
  }

  const text = stringOf(value);

  if (text !== null) {
    return looksLikeClasses(text);
  }

  if (
    value.type === "CallExpression" &&
    value.callee.type === "Identifier" &&
    value.callee.name === "cn"
  ) {
    return true;
  }

  if (value.type === "ObjectExpression") {
    return (
      value.properties.length > 0 &&
      value.properties.every(
        (property) =>
          property.type === "Property" && holdsClasses(property.value)
      )
    );
  }

  return false;
};

const isTypeLiteral = (annotation) =>
  annotation?.type === "TSTypeLiteral" ||
  (annotation?.type === "TSIntersectionType" &&
    annotation.types.some(isTypeLiteral));

const isInlineSegmentConfig = (declaration) =>
  declaration.type === "VariableDeclaration" &&
  declaration.declarations.every(
    (declarator) =>
      declarator.id.type === "Identifier" &&
      INLINE_SEGMENT_CONFIG.has(declarator.id.name)
  );

const exportList = {
  create: (context) => ({
    ExportDefaultDeclaration: (node) => {
      if (node.declaration.type !== "Identifier") {
        context.report({
          message:
            "Declare the value, then `export default Name` at the bottom.",
          node,
        });
      }
    },
    ExportNamedDeclaration: (node) => {
      if (node.declaration && !isInlineSegmentConfig(node.declaration)) {
        context.report({
          message:
            "Export through one `export { ... }` list at the bottom of the file.",
          node,
        });
      }
    },
  }),
};

const propsType = {
  create: (context) => ({
    VariableDeclarator: (node) => {
      if (node.id.type !== "Identifier" || !PASCAL_CASE.test(node.id.name)) {
        return;
      }

      const fn = unwrap(node.init);

      if (fn?.type !== "ArrowFunctionExpression") {
        return;
      }

      const [props] = fn.params;

      if (isTypeLiteral(props?.typeAnnotation?.typeAnnotation)) {
        context.report({
          message: `Declare \`type ${node.id.name}Props\` above the component.`,
          node: props,
        });
      }
    },
  }),
};

const defaultExportOf = (program) =>
  program.body.find(
    (statement) =>
      statement.type === "ExportDefaultDeclaration" &&
      statement.declaration.type === "Identifier"
  )?.declaration.name;

const isStyleObject = (declarator) =>
  declarator.id.typeAnnotation?.typeAnnotation?.typeName?.name ===
  "CSSProperties";

const constantCase = {
  create: (context) => ({
    "Program > VariableDeclaration[kind=const] > VariableDeclarator": (
      node
    ) => {
      if (
        node.id.type === "Identifier" &&
        !CONSTANT_CASE.test(node.id.name) &&
        !NEXT_EXPORTS.has(node.id.name) &&
        node.id.name !== defaultExportOf(context.sourceCode.ast) &&
        isConstant(node.init) &&
        (isStyleObject(node) || !holdsClasses(node.init))
      ) {
        context.report({
          message: `Name the module constant \`${node.id.name}\` in UPPER_SNAKE_CASE.`,
          node: node.id,
        });
      }
    },
  }),
};

const noClassVariable = {
  create: (context) => ({
    VariableDeclarator: (node) => {
      if (!isStyleObject(node) && holdsClasses(node.init)) {
        context.report({
          message:
            "Move these classes into a primitive (cva variants) or inline them in className.",
          node: node.id,
        });
      }
    },
  }),
};

const WAITS = new Set(["delay", "sleep", "wait", "waitForTimeout"]);

const FROM_SRC = /(?:^|\/)src(?:\/|$)/u;

const calleeName = (callee) => {
  if (callee.type === "Identifier") {
    return callee.name;
  }

  return callee.type === "MemberExpression" &&
    callee.property.type === "Identifier"
    ? callee.property.name
    : null;
};

const windowsOf = (program) => {
  const imported = new Set();
  const local = new Map();

  for (const statement of program.body) {
    if (
      statement.type === "ImportDeclaration" &&
      FROM_SRC.test(statement.source.value)
    ) {
      for (const specifier of statement.specifiers) {
        imported.add(specifier.local.name);
      }
    }

    const declaration =
      statement.type === "ExportNamedDeclaration"
        ? statement.declaration
        : statement;

    if (declaration?.type === "VariableDeclaration") {
      for (const declarator of declaration.declarations) {
        if (declarator.id.type === "Identifier" && declarator.init) {
          local.set(declarator.id.name, declarator.init);
        }
      }
    }
  }

  return { imported, local };
};

const paramNames = (fn) =>
  fn.params.map((param) => {
    const target = param.type === "AssignmentPattern" ? param.left : param;

    return target.type === "Identifier" ? target.name : "";
  });

const isFunction = (node) =>
  node?.type === "ArrowFunctionExpression" ||
  node?.type === "FunctionExpression" ||
  node?.type === "FunctionDeclaration";

const children = (node) =>
  Object.entries(node).flatMap(([key, value]) => {
    if (key === "parent") {
      return [];
    }

    if (Array.isArray(value)) {
      return value.filter((item) => typeof item?.type === "string");
    }

    return typeof value?.type === "string" ? [value] : [];
  });

const leavesOf = (node, scope, seen) => {
  const value = unwrap(node);

  if (!value) {
    return null;
  }

  if (value.type === "Literal" && typeof value.value === "number") {
    return { fromSrc: false, literal: value.value, params: [] };
  }

  if (value.type === "Identifier") {
    if (scope.imported.has(value.name)) {
      return { fromSrc: true, literal: null, params: [] };
    }

    if (scope.params.has(value.name)) {
      return { fromSrc: false, literal: null, params: [value.name] };
    }

    const init = scope.local.get(value.name);

    if (init === undefined || seen.has(value.name)) {
      return null;
    }

    return leavesOf(init, scope, new Set([...seen, value.name]));
  }

  if (
    value.type === "MemberExpression" &&
    value.object.type === "Identifier" &&
    scope.imported.has(value.object.name)
  ) {
    return { fromSrc: true, literal: null, params: [] };
  }

  if (value.type === "UnaryExpression") {
    return leavesOf(value.argument, scope, seen);
  }

  if (value.type === "BinaryExpression") {
    const left = leavesOf(value.left, scope, seen);
    const right = leavesOf(value.right, scope, seen);

    return left === null || right === null
      ? null
      : {
          fromSrc: left.fromSrc === true || right.fromSrc === true,
          literal: null,
          params: [...left.params, ...right.params],
        };
  }

  return null;
};

const allowed = (leaves) =>
  leaves !== null &&
  (leaves.fromSrc === true || leaves.literal === 0 || leaves.params.length > 0);

const waitIndex = (call, forwarders) => {
  const name = calleeName(call.callee);

  if (name === null) {
    return null;
  }

  return WAITS.has(name) ? 0 : (forwarders.get(name) ?? null);
};

const walk = (node, params, visit) => {
  const inner = isFunction(node)
    ? new Set([...params, ...paramNames(node).filter(Boolean)])
    : params;

  visit(node, inner);

  for (const child of children(node)) {
    walk(child, inner, visit);
  }
};

const forwardersOf = (program, windows) => {
  const forwarders = new Map();
  const functions = [];

  for (const statement of program.body) {
    const declaration =
      statement.type === "ExportNamedDeclaration"
        ? statement.declaration
        : statement;

    if (declaration?.type === "VariableDeclaration") {
      for (const declarator of declaration.declarations) {
        if (
          declarator.id.type === "Identifier" &&
          isFunction(declarator.init)
        ) {
          functions.push([declarator.id.name, declarator.init]);
        }
      }
    } else if (declaration?.type === "FunctionDeclaration" && declaration.id) {
      functions.push([declaration.id.name, declaration]);
    }
  }

  for (let changed = true; changed;) {
    changed = false;

    for (const [name, fn] of functions) {
      const own = paramNames(fn);

      walk(fn.body, new Set(own.filter(Boolean)), (node, params) => {
        if (node.type !== "CallExpression" || forwarders.has(name)) {
          return;
        }

        const index = waitIndex(node, forwarders);
        const leaves =
          index === null
            ? null
            : leavesOf(
                node.arguments[index],
                { ...windows, params },
                new Set()
              );
        const param = leaves?.params.find(
          (item) => item !== "" && own.includes(item)
        );

        if (param !== undefined) {
          forwarders.set(name, own.indexOf(param));
          changed = true;
        }
      });
    }
  }

  return forwarders;
};

const noLiteralWait = {
  create: (context) => ({
    Program: (program) => {
      const windows = windowsOf(program);
      const forwarders = forwardersOf(program, windows);

      walk(program, new Set(), (node, params) => {
        if (node.type !== "CallExpression") {
          return;
        }

        const index = waitIndex(node, forwarders);
        const delay = index === null ? undefined : node.arguments[index];

        if (
          delay !== undefined &&
          !allowed(leavesOf(delay, { ...windows, params }, new Set()))
        ) {
          context.report({
            message: `Wait for a signal (settled(), flushNow() after a rule window imported from src, expect.poll, vi.waitFor), not a fixed ${calleeName(node.callee)}. Only a window imported from src, or arithmetic on one, may be waited out.`,
            node: delay,
          });
        }
      });
    },
  }),
};

const SKIP_CALLS = new Set(["runIf", "skipIf"]);

const namedCondition = (node) =>
  node?.type === "Identifier" ||
  (node?.type === "UnaryExpression" &&
    node.operator === "!" &&
    node.argument.type === "Identifier");

const namedSkip = {
  create: (context) => ({
    CallExpression: (node) => {
      if (
        node.callee.type === "MemberExpression" &&
        node.callee.property.type === "Identifier" &&
        SKIP_CALLS.has(node.callee.property.name) &&
        !namedCondition(node.arguments[0])
      ) {
        context.report({
          message: `Give the ${node.callee.property.name} condition a name that says why, like \`const NO_VIEW_TIMELINE = !CSS.supports(...)\`.`,
          node: node.arguments[0] ?? node,
        });
      }
    },
  }),
};

const BOUNDS = new Set([
  "toBeGreaterThan",
  "toBeGreaterThanOrEqual",
  "toBeLessThan",
  "toBeLessThanOrEqual",
]);

const noLooseCount = {
  create: (context) => ({
    CallExpression: (node) => {
      const [bound] = node.arguments;

      if (
        node.callee.type === "MemberExpression" &&
        node.callee.property.type === "Identifier" &&
        BOUNDS.has(node.callee.property.name) &&
        unwrap(bound)?.type === "Literal"
      ) {
        context.report({
          message:
            "A bare number in a bound usually stands in for a count the test could know. Assert the exact value, or name the bound and why it is a bound.",
          node: bound,
        });
      }
    },
  }),
};

const outsideSnippets = (rule) => ({
  create: (context) =>
    context.filename.includes("/snippets/") ? {} : rule.create(context),
});

const plugin = {
  meta: { name: "style" },
  rules: {
    "constant-case": outsideSnippets(constantCase),
    "export-list": outsideSnippets(exportList),
    "no-class-variable": outsideSnippets(noClassVariable),
    "named-skip": namedSkip,
    "no-literal-wait": noLiteralWait,
    "no-loose-count": noLooseCount,
    "props-type": outsideSnippets(propsType),
  },
};

export default plugin;
