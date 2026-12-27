// run: npx tsx src/lib/page-icon.test.ts
import assert from "node:assert/strict";
import * as lucide from "lucide-react";
import { iconNames } from "lucide-react/dynamic";
import { formatIcon, ICON_GROUPS, ICON_VALUE, parseIcon } from "./page-icon";

const missing = ICON_GROUPS.flatMap((g) => [g.tab, ...g.icons]).filter((n) => !(iconNames as string[]).includes(n));
assert.deepEqual(missing, []);
// the picker looks components up by PascalCase name
const pascal = (n: string) => n.replace(/(^|-)(\w)/g, (_, __, l: string) => l.toUpperCase());
assert.deepEqual(ICON_GROUPS.flatMap((g) => [g.tab, ...g.icons]).filter((n) => !(pascal(n) in lucide)), []);
assert.equal(formatIcon("leaf", "gray"), "leaf");
assert.deepEqual(parseIcon(formatIcon("leaf", "red")), { name: "leaf", color: "red" });
assert.ok(ICON_VALUE.test("grid-3x3:blue"));
assert.ok(!ICON_VALUE.test("../x") && !ICON_VALUE.test("a:pink"));
console.log("ok");
