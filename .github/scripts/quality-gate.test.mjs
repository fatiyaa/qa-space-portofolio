import assert from "node:assert/strict";
import test from "node:test";
import { evaluate, hasTestChange } from "./quality-gate.mjs";

const validBody = `## Linked spec / PRD

https://github.com/example/platform/blob/main/docs/spec/functional/AUTH-authentication-and-tenancy.md

## Acceptance criteria / test scenarios

- Login with a valid admin account returns 200 and a token.
- Login with a wrong password returns 401 and no token.

## Solution / design plan

Change api/app/controllers/api/v1/auth_controller.rb to compare the normalized email,
return the documented error envelope, and cover the change with an API request test.

## Tests

- e2e/tests/TC-AUTH-001/test.spec.ts

## Definition of Done

- [x] Linked inputs above are real, not placeholders
- [x] Acceptance criteria cover the changed behaviour
- [x] Design plan names the affected layers
- [x] A regression test was added or updated, or this is a docs-only change
- [x] No failing check was deleted or weakened`;

function bodyWithout(section) {
  return validBody
    .split("\n")
    .filter((line) => !line.toLowerCase().startsWith(`## ${section.toLowerCase()}`))
    .join("\n");
}

test("accepts a complete pull request with a source change and a test", () => {
  const result = evaluate({
    body: validBody,
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb", "e2e/tests/TC-AUTH-001/test.spec.ts"],
  });
  assert.equal(result.ok, true, result.errors.join("; "));
});

test("blocks a missing linked spec", () => {
  const result = evaluate({
    body: bodyWithout("Linked spec / PRD"),
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb", "e2e/tests/TC-AUTH-001/test.spec.ts"],
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /Missing section: ## Linked spec/);
});

test("blocks a placeholder linked spec", () => {
  const result = evaluate({
    body: validBody.replace(
      "https://github.com/example/platform/blob/main/docs/spec/functional/AUTH-authentication-and-tenancy.md",
      "TBD",
    ),
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb", "e2e/tests/TC-AUTH-001/test.spec.ts"],
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /Linked spec \/ PRD needs/);
});

test("blocks acceptance criteria without at least two concrete items", () => {
  const result = evaluate({
    body: validBody.replace(
      "- Login with a valid admin account returns 200 and a token.\n- Login with a wrong password returns 401 and no token.",
      "- Login works.",
    ),
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb", "e2e/tests/TC-AUTH-001/test.spec.ts"],
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /Acceptance criteria needs/);
});

test("accepts a Given/When/Then scenario without bullet items", () => {
  const result = evaluate({
    body: validBody.replace(
      "- Login with a valid admin account returns 200 and a token.\n- Login with a wrong password returns 401 and no token.",
      "Given an admin user, when valid credentials are posted, then the API returns 200 with a token.",
    ),
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb", "e2e/tests/TC-AUTH-001/test.spec.ts"],
  });
  assert.equal(result.ok, true, result.errors.join("; "));
});

test("blocks a missing design plan", () => {
  const result = evaluate({
    body: bodyWithout("Solution / design plan"),
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb", "e2e/tests/TC-AUTH-001/test.spec.ts"],
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /Missing section: ## Solution/);
});

test("blocks an unchecked Definition of Done item", () => {
  const result = evaluate({
    body: validBody.replace(
      "- [x] No failing check was deleted or weakened",
      "- [ ] No failing check was deleted or weakened",
    ),
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb", "e2e/tests/TC-AUTH-001/test.spec.ts"],
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /unchecked item/);
});

test("blocks a source change with no test change", () => {
  const result = evaluate({
    body: validBody,
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb"],
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /no added or updated test/);
});

test("allows a docs-only change without a test", () => {
  const result = evaluate({
    body: validBody,
    changedFiles: ["docs/test/AUTH-authentication-and-tenancy.md", "docs/spec/overview.md"],
  });
  assert.equal(result.ok, true, result.errors.join("; "));
});

test("recognises API specs and Playwright tests as tests", () => {
  assert.equal(hasTestChange(["api/spec/requests/auth_spec.rb"]), true);
  assert.equal(hasTestChange(["e2e/tests/TC-AUTH-001/test.spec.ts"]), true);
  assert.equal(hasTestChange(["web/src/pages/Login.tsx"]), false);
});

test("ignores HTML-comment placeholders", () => {
  const result = evaluate({
    body: validBody.replace(
      "https://github.com/example/platform/blob/main/docs/spec/functional/AUTH-authentication-and-tenancy.md",
      "<!-- replace with the link -->",
    ),
    changedFiles: ["api/app/controllers/api/v1/auth_controller.rb", "e2e/tests/TC-AUTH-001/test.spec.ts"],
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join("\n"), /Linked spec \/ PRD needs/);
});
