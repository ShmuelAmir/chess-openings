// An oxlint JS plugin (ESLint's plugin API) with the one rule the built-in
// rules can't express: no optional chaining inside `expect(...)`.
// `expect(view.practice?.saveState).toBeNull()` passes when `practice` itself
// is null, so the `?.` quietly weakens the assertion. Such assertions got past
// tsc, the tests and two reviews in the TypeScript migration (issue #102).
//
// Node loads this file with its built-in type stripping, so it may use type
// annotations only (no enums or other syntax that emits code).

/** The few ESTree node fields this rule reads. */
type Node = {
  type: string;
  parent?: Node;
  callee?: Node;
  name?: string;
  arguments?: Node[];
};

type Context = {
  report: (problem: { node: Node; message: string }) => void;
};

const FUNCTIONS = new Set([
  "ArrowFunctionExpression",
  "FunctionExpression",
  "FunctionDeclaration",
]);

/** Whether `node` is an argument of a call to `expect`, at any depth. */
function insideExpect(node: Node): boolean {
  let child = node;
  for (let parent = node.parent; parent; parent = parent.parent) {
    // A callback passed to expect, as in `expect(() => …).toThrow()`, runs
    // its own code; an optional chain in there doesn't weaken the assertion.
    if (FUNCTIONS.has(parent.type)) return false;
    if (
      parent.type === "CallExpression" &&
      parent.callee?.type === "Identifier" &&
      parent.callee.name === "expect" &&
      parent.arguments?.includes(child)
    ) {
      return true;
    }
    child = parent;
  }
  return false;
}

const noOptionalChainInExpect = {
  meta: {
    type: "problem",
    docs: {
      description: "Disallow optional chaining inside expect(...)",
    },
  },
  create(context: Context) {
    return {
      ChainExpression(node: Node) {
        if (!insideExpect(node)) return;
        context.report({
          node,
          message:
            "Optional chaining inside expect() passes when the object is missing. " +
            "Assert the object first, or narrow it before the expect.",
        });
      },
    };
  },
};

export default {
  meta: { name: "expect" },
  rules: { "no-optional-chain": noOptionalChainInExpect },
};
