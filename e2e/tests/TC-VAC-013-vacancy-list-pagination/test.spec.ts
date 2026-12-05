import { expect, test } from "@playwright/test";
import { api } from "../../lib/api";
import { fixtures } from "../../lib/fixtures";

test("vacancy list exposes pagination and reaches older records", async ({
  page,
}) => {
  const f = fixtures();
  const newest = `${f.prefix} VAC 25`;
  const oldest = `${f.prefix} VAC 01`;

  await page.goto("/vacancies");
  await expect(page.getByText(newest)).toBeVisible();
  await expect(page.getByText(oldest)).toHaveCount(0);

  const next = page.getByRole("button", { name: /next/i });
  const previous = page.getByRole("button", { name: /previous/i });

  await expect(next, "list needs a Next control driven by API meta").toBeEnabled();
  await expect(previous, "Previous must be disabled on page 1").toBeDisabled();

  await next.click();
  await expect(page.getByText(oldest), "page 2 must expose older records").toBeVisible();

  await previous.click();
  await expect(page.getByText(newest), "Previous must restore page 1").toBeVisible();
  await expect(previous).toBeDisabled();
});
