import { test } from "node:test";
import assert from "node:assert";
import { CARD_VERSION } from "../src/model.js";

test("card version is set", () => { assert.ok(CARD_VERSION); });
