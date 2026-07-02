import { test, expect } from '@playwright/test';

// Single happy-path smoke: load the seeded dashboard, create a task, filter (asserting the URL
// search params change), toggle table<->board keeping filters, and assign a task to a user.
// Also captures the two visual-confirmation screenshots to .dev/logs/.
test('dashboard happy path across table and board views', async ({ page }) => {
  const uniqueTitle = `E2E smoke task ${Date.now()}`;

  // --- Load: seeded tasks render in the default (table) view ---
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dallio Tasks' })).toBeVisible();
  await expect(page.getByText('Set up local Postgres')).toBeVisible();
  await expect(page.getByText('Draft the REST API')).toBeVisible();

  // --- Create a new task via the dialog ---
  await page.getByRole('button', { name: 'New task' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByPlaceholder('Task title').fill(uniqueTitle);
  await dialog.getByRole('button', { name: 'Create task' }).click();
  await expect(dialog).not.toBeVisible();
  // The new task shows up in the table (default sort createdAt desc -> top of the list).
  await expect(page.getByText(uniqueTitle)).toBeVisible();

  // Screenshot: populated table view.
  await page.screenshot({ path: '.dev/logs/ui-table.png', fullPage: false });

  // --- Apply a priority filter; assert list narrows + URL search params change ---
  await page.getByLabel('Filter by priority').click();
  await page.getByRole('option', { name: 'High' }).click();
  await expect(page).toHaveURL(/priority=HIGH/);
  // Only the HIGH seed remains; the new MEDIUM task and the MEDIUM seed drop out.
  await expect(page.getByText('Set up local Postgres')).toBeVisible();
  await expect(page.getByText(uniqueTitle)).toHaveCount(0);
  await expect(page.getByText('Draft the REST API')).toHaveCount(0);

  // --- Toggle table -> board; filter is kept in the URL ---
  await page.getByRole('tab', { name: 'Board' }).click();
  await expect(page).toHaveURL(/view=board/);
  await expect(page).toHaveURL(/priority=HIGH/);
  await expect(page.getByRole('heading', { name: 'To do' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Done' })).toBeVisible();

  // --- Toggle board -> table; still keeps the filter, drops the view param ---
  await page.getByRole('tab', { name: 'Table' }).click();
  await expect(page).not.toHaveURL(/view=board/);
  await expect(page).toHaveURL(/priority=HIGH/);

  // --- Clear filters -> full list back ---
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page).not.toHaveURL(/priority=HIGH/);
  await expect(page.getByText(uniqueTitle)).toBeVisible();

  // --- Assign the new task to a user ---
  // Wait for the actual POST /assign response so we assert real server persistence (not just the
  // optimistic cache patch) and don't race the browser-context close before the write lands.
  const row = page.getByRole('row').filter({ hasText: uniqueTitle });
  const assignResponse = page.waitForResponse(
    (r) => /\/assign$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST',
  );
  await row.getByLabel('Assignee').click();
  await page.getByRole('option', { name: 'Ada Lovelace' }).click();
  const resp = await assignResponse;
  expect(resp.ok()).toBeTruthy();
  await expect(row.getByLabel('Assignee')).toContainText('Ada Lovelace');
  // Reload to prove the assignment survives a fresh fetch from the server.
  await page.reload();
  await expect(
    page.getByRole('row').filter({ hasText: uniqueTitle }).getByLabel('Assignee'),
  ).toContainText('Ada Lovelace');

  // --- Board view populated: capture the kanban screenshot ---
  await page.getByRole('tab', { name: 'Board' }).click();
  await expect(page).toHaveURL(/view=board/);
  await expect(page.getByRole('heading', { name: 'In progress' })).toBeVisible();
  // Let optimistic/settled cards paint before the shot.
  await expect(page.getByText('Set up local Postgres')).toBeVisible();
  await page.screenshot({ path: '.dev/logs/ui-board.png', fullPage: false });
});
