import { register } from "node:module";

const tsExtensionHook = `
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (err) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !specifier.endsWith(".ts") &&
      !specifier.endsWith(".tsx") &&
      !specifier.endsWith(".mjs") &&
      !specifier.endsWith(".js")
    ) {
      return await nextResolve(specifier + ".ts", context);
    }
    throw err;
  }
}
`;

register("data:text/javascript," + encodeURIComponent(tsExtensionHook));
await import("./calculations.test.ts");
