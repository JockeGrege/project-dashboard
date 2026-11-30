import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("file an idea with the keyboard and see it in the feed", async ({ page }) => {
  await page.goto("/#/");
  await expect(
    page.getByRole("link", { name: /hypomone/i }),
  ).toBeVisible();

  // `a` from anywhere opens the capture overlay.
  await page.locator("body").press("a");

  const idea = "check the retry backoff on flaky wifi";
  await page.getByPlaceholder("What's the improvement?").fill(idea);

  await page.getByPlaceholder("project").fill("core");
  await page.getByRole("button", { name: "CO core" }).click();

  // Exact name, scoped to the dialog: "Add an issue" (floating button) and
  // "Add image" (attachment picker) also start with "Add".
  await page
    .getByRole("dialog", { name: "Add an idea" })
    .getByRole("button", { name: "Add ⌘⏎", exact: true })
    .click();

  await expect(page.getByText("Added to core")).toBeVisible();
  await expect(page.getByText(idea)).toBeVisible();
});

test("issue text is multi-line and expands to full screen", async ({ page }) => {
  await page.goto("/#/");
  await page.locator("body").press("a");

  const field = page.getByLabel("Issue text");
  await field.fill("line one\nline two");
  await expect(field).toHaveValue("line one\nline two");

  await page.getByRole("button", { name: "Expand editor to full screen" }).click();
  const full = page.getByRole("dialog", { name: "Issue text" });
  await expect(full).toBeVisible();
  await full.getByRole("textbox").fill("line one\nline two\nline three");
  await page.getByRole("button", { name: "Done" }).click();

  await expect(field).toHaveValue("line one\nline two\nline three");
});

test("⌘⏎ files the idea even when focus has left the textarea", async ({
  page,
}) => {
  await page.goto("/#/");
  await page.locator("body").press("a");

  const idea = "harden the offline cache eviction";
  await page.getByPlaceholder("What's the improvement?").fill(idea);
  await page.getByPlaceholder("project").fill("core");
  await page.getByRole("button", { name: "CO core" }).click();

  // Picking a project unmounts the button that had focus, so focus falls to
  // <body> — outside the panel. ⌘⏎ must still file, without a tag selected.
  await page.locator("body").press("ControlOrMeta+Enter");

  await expect(page.getByText("Added to core")).toBeVisible();
  await expect(page.getByText(idea)).toBeVisible();
});

test("deleting an issue asks to confirm first", async ({ page }) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: "CO core project" }).click();
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

  const actions = page.getByRole("button", { name: "Issue actions" }).first();
  await actions.click();
  await page.getByRole("menuitem", { name: "Delete" }).click();

  const dialog = page.getByRole("alertdialog", { name: "Delete this issue?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();

  // Confirming this time actually removes the row.
  const before = await page.getByRole("listitem").count();
  await actions.click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(page.getByRole("listitem")).toHaveCount(before - 1);
});

test("bulk-delete done issues and bulk-delete dismissed issues", async ({
  page,
}) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: "CO core project" }).click();
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

  await page.getByRole("button", { name: "done", exact: true }).click();
  const clearDone = page.getByRole("button", { name: /delete all done/i });
  await expect(clearDone).toBeVisible();
  await clearDone.click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(clearDone).toBeHidden();
  await expect(
    page.getByText("No issues match this filter."),
  ).toBeVisible();

  await page.getByRole("button", { name: "dismissed", exact: true }).click();
  const clearDismissed = page.getByRole("button", {
    name: /delete all dismissed/i,
  });
  await expect(clearDismissed).toBeVisible();
  await clearDismissed.click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(clearDismissed).toBeHidden();
});

test("paste a screenshot into the composer, file it, and open the lightbox", async ({
  page,
}) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: "CO core project" }).click();
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

  const composerText = page.getByLabel("New issue text");
  await composerText.fill("layout breaks at this width");

  // Simulate pasting an image: a 1×1 PNG dropped onto the textarea as a File.
  await composerText.evaluate(async (el) => {
    const b64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const file = new File([bytes], "screenshot.png", { type: "image/png" });
    const dt = new DataTransfer();
    dt.items.add(file);
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: dt,
        bubbles: true,
        cancelable: true,
      }),
    );
  });

  // A preview shows immediately; Add is blocked until the upload settles.
  await expect(page.getByRole("list", { name: "Attached images" }).locator("img")).toBeVisible();
  const addBtn = page.getByRole("button", { name: "Add", exact: true }).last();
  await expect(addBtn).toBeDisabled();
  await expect(addBtn).toBeEnabled();

  await addBtn.click();

  // The filed issue shows a thumbnail; clicking it opens the lightbox.
  const thumb = page.getByRole("button", { name: /view image 1 of 1/i });
  await expect(thumb).toBeVisible();
  await thumb.click();
  const dialog = page.getByRole("dialog", { name: /image 1 of 1/i });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("attach an image with the file picker", async ({ page }) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: "CO core project" }).click();
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

  await page.getByLabel("New issue text").fill("crash on the settings screen");

  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "picked.png", mimeType: "image/png", buffer: png });

  await expect(
    page.getByRole("list", { name: "Attached images" }).locator("img"),
  ).toBeVisible();

  const addBtn = page.getByRole("button", { name: "Add", exact: true }).last();
  await expect(addBtn).toBeEnabled();
  await addBtn.click();

  await expect(
    page.getByRole("button", { name: /view image 1 of 1/i }),
  ).toBeVisible();
});

test("the Back button closes an overlay instead of navigating away", async ({
  page,
}) => {
  await page.goto("/#/");
  await expect(page.getByRole("link", { name: /hypomone/i })).toBeVisible();

  await page.locator("body").press("a");
  const panel = page.getByRole("dialog", { name: "Add an idea" });
  await expect(panel).toBeVisible();

  // The device Back button / Android back gesture reaches the SPA as a popstate;
  // `history.back()` is that, without page.goBack()'s reload-on-timeout fallback.
  await page.evaluate(() => history.back());

  // The overlay is gone but we're still on the dashboard, not the page before it.
  await expect(panel).toBeHidden();
  await expect(page.getByRole("link", { name: /hypomone/i })).toBeVisible();
});

test("the Back button leaves the full-screen editor like Done", async ({
  page,
}) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: "CO core project" }).click();
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

  const actions = page.getByRole("button", { name: "Issue actions" }).first();
  await actions.click();
  await page.getByRole("menuitem", { name: /edit text/i }).click();

  const editor = page.getByLabel("Edit issue text");
  await editor.fill("reworded while full-screen");
  await editor
    .locator("xpath=..")
    .getByRole("button", { name: "Expand editor to full screen" })
    .click();
  const full = page.getByRole("dialog", { name: "Edit issue text" });
  await expect(full).toBeVisible();

  await page.evaluate(() => history.back());

  // Editor closed, the edit is kept, and we never left the project screen.
  await expect(full).toBeHidden();
  await expect(editor).toHaveValue("reworded while full-screen");
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();
});

test("command search jumps to a project", async ({ page }) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");

  await page.getByPlaceholder("Search projects and issues…").fill("mixer");
  await page.getByRole("button", { name: "MI mixer project" }).click();

  await expect(page).toHaveURL(/#\/project\//);
  await expect(page.getByRole("heading", { name: "mixer" })).toBeVisible();
});

test("a picked tag stays inside the composer card", async ({ page }) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: "CO core project" }).click();
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

  const trigger = page.getByRole("button", { name: "Choose a tag" });
  await trigger.click();
  // The longest tag name — the widest chip the trigger has to hold.
  await page.getByRole("group", { name: "Tag" }).getByRole("button", { name: "documentation" }).click();

  // The trigger must grow to fit the chip, not centre it over a fixed-width
  // box (which pushed it out past the card's left edge).
  const card = page.getByLabel("New issue text").locator("xpath=ancestor::div[contains(@class,'composer')][1]");
  const cardBox = (await card.boundingBox())!;
  const chipBox = (await trigger.getByText("documentation").boundingBox())!;
  const triggerBox = (await trigger.boundingBox())!;
  expect(chipBox.x).toBeGreaterThanOrEqual(cardBox.x);
  expect(chipBox.x).toBeGreaterThanOrEqual(triggerBox.x);
  expect(chipBox.x + chipBox.width).toBeLessThanOrEqual(triggerBox.x + triggerBox.width);
});

test("the issue menu leads with Mark done, above Edit text", async ({ page }) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: "CO core project" }).click();
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

  await page.getByRole("button", { name: "Issue actions" }).first().click();
  const items = await page.getByRole("menuitem").allTextContents();
  expect(items[0]).toBe("Mark done");
  expect(items.indexOf("Mark done")).toBeLessThan(items.indexOf("Edit text"));
});

for (const width of [1280, 390]) {
  test(`the tag control sits on the right, before the hint and Add (${width}px wide)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/#/");
    await page.locator("body").press("ControlOrMeta+k");
    await page.getByPlaceholder("Search projects and issues…").fill("core");
    await page.getByRole("button", { name: "CO core project" }).click();
    await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

    const tag = (await page.getByRole("button", { name: "Choose a tag" }).boundingBox())!;
    const add = (await page.getByRole("button", { name: "Add", exact: true }).last().boundingBox())!;
    expect(tag.x).toBeGreaterThan(width / 2); // on the right-hand side
    expect(tag.x + tag.width).toBeLessThanOrEqual(add.x);

    // Wide screens show the "⌘⏎ to add" hint between them: tag, hint, Add.
    // Narrow screens hide it, and tag sits right next to Add.
    const hint = page.getByText("⌘⏎ to add");
    const next = (await hint.isVisible()) ? (await hint.boundingBox())! : add;
    expect(tag.x + tag.width).toBeLessThanOrEqual(next.x);
    expect(next.x - (tag.x + tag.width)).toBeLessThan(24); // neighbours, not opposite ends
    if (await hint.isVisible()) expect(next.x + next.width).toBeLessThanOrEqual(add.x);
  });
}

test("mark an issue ongoing: orange row, ◐ mark, still in the feed, back to open", async ({ page }) => {
  await page.goto("/#/");
  await page.locator("body").press("ControlOrMeta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: "CO core project" }).click();
  await expect(page.getByRole("heading", { name: "core" })).toBeVisible();

  const row = page.locator("[data-ongoing]");
  await expect(row).toHaveCount(0);

  await page.getByRole("button", { name: "Issue actions" }).first().click();
  const items = await page.getByRole("menuitem").allTextContents();
  expect(items.slice(0, 3)).toEqual(["Mark done", "Mark ongoing", "Dismiss"]);
  await page.getByRole("menuitem", { name: "Mark ongoing" }).click();

  await expect(row).toHaveCount(1);
  await expect(row.getByRole("img", { name: "Ongoing" })).toBeVisible();

  // The status filter has an "ongoing" chip that shows just this issue.
  await page.getByRole("button", { name: "ongoing", exact: true }).click();
  await expect(page.locator("[data-ongoing]")).toHaveCount(1);
  await page.getByRole("button", { name: "all", exact: true }).last().click();

  // Ongoing counts as unresolved: it stays in the dashboard's open-issues feed.
  await page.getByRole("link", { name: /back/i }).click();
  await expect(page.locator("a[data-ongoing]")).toHaveCount(1);

  // And it can go back to open.
  await page.locator("a[data-ongoing]").click();
  await page.locator("[data-ongoing]").getByRole("button", { name: "Issue actions" }).click();
  await page.getByRole("menuitem", { name: "Back to open" }).click();
  await expect(page.locator("[data-ongoing]")).toHaveCount(0);
});

test("pause, archive, restore and delete a project, with undo", async ({ page }) => {
  await page.goto("/#/");
  const board = page.locator("section").filter({ has: page.getByText("projects", { exact: true }) });
  const coreCard = board.getByRole("link", { name: /\bcore\b/ });
  await coreCard.click();

  // Deactivate: banner on the page, dimmed + labelled card on the board.
  await page.getByRole("button", { name: "Project actions" }).click();
  await page.getByRole("menuitem", { name: "Deactivate" }).click();
  await expect(page.getByText("Deactivated core")).toBeVisible();
  await expect(page.getByText("Dimmed and sorted last on the board.", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "‹ back" }).click();
  // Sorted last, so with 6 cards a page it has moved to page 2.
  await expect(coreCard).toHaveCount(0);
  await page.getByRole("button", { name: /next/i }).click();
  await expect(coreCard).toHaveAttribute("data-inactive", "true");
  await expect(coreCard).toContainText("inactive");

  // Archive: off the board, still in search (marked), Restore from the banner.
  await coreCard.click();
  await page.getByRole("button", { name: "Project actions" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await page.getByRole("link", { name: "‹ back" }).click();
  await expect(coreCard).toHaveCount(0);
  await page.locator("body").press("Meta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("core");
  await page.getByRole("button", { name: /core.*archived project/ }).click();
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByText("Restored core")).toBeVisible();
  await page.getByRole("link", { name: "‹ back" }).click();
  await expect(coreCard).toBeVisible();
  await expect(coreCard).not.toHaveAttribute("data-inactive", "true");

  // Delete: confirm, land on the board, Undo brings it back.
  await coreCard.click();
  await page.getByRole("button", { name: "Project actions" }).click();
  await page.getByRole("menuitem", { name: "Delete project…" }).click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(coreCard).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(coreCard).toBeVisible();
});

test("right-click a card for project actions, without opening it", async ({ page }) => {
  await page.goto("/#/");
  const board = page.locator("section").filter({ has: page.getByText("projects", { exact: true }) });
  const card = board.getByRole("link", { name: /\bmixer\b/ });

  // Escape closes it and nothing changes.
  await card.click({ button: "right" });
  const menu = page.getByRole("menu", { name: "mixer actions" });
  await expect(menu.getByRole("menuitem", { name: "Deactivate" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);

  // Delete from the board: confirm, gone, Undo brings it back.
  await card.click({ button: "right" });
  await menu.getByRole("menuitem", { name: "Delete project…" }).click();
  await expect(page.getByText("Delete “mixer”?")).toBeVisible();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(card).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(card).toBeVisible();
});

test("archived projects live under a quiet Archived tab on the board", async ({ page }) => {
  await page.goto("/#/");
  const board = page.locator("section").filter({ has: page.getByText("projects", { exact: true }) });
  const card = board.getByRole("link", { name: /\bmixer\b/ });

  // No tab until something is archived.
  await expect(page.getByRole("tab", { name: /archived/i })).toHaveCount(0);

  await card.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(card).toHaveCount(0);

  const tab = page.getByRole("tab", { name: "archived 1" });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await expect(card).toBeVisible();
  // Sort and view controls belong to the board, not the archive.
  await expect(page.getByRole("group", { name: "Project view" })).toBeHidden();

  // Restore the last one: the tab goes away and the board is back.
  await card.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Restore" }).click();
  await expect(page.getByRole("tab", { name: /archived/i })).toHaveCount(0);
  await expect(card).toBeVisible();
});

test("select several projects and act on them together, with undo", async ({ page }) => {
  await page.goto("/#/");
  const board = page.getByRole("region", { name: "Projects" });
  await page.getByRole("button", { name: "select", exact: true }).click();

  // Cards toggle instead of opening; the new-project tile steps aside.
  const core = board.getByRole("button", { name: /\bcore\b/ });
  const notes = board.getByRole("button", { name: /\bnotes\b/ });
  await core.click();
  await notes.click();
  await expect(core).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole("link", { name: /new project/i }).first()).toBeVisible(); // header link stays
  const bar = page.getByRole("toolbar", { name: "Selected projects" });
  await expect(bar).toContainText("2 selected");

  // Archive both: gone from the board, one Undo brings both back.
  await bar.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByText("Archived 2 projects")).toBeVisible();
  await expect(board.getByRole("link", { name: /\bcore\b/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(board.getByRole("link", { name: /\bcore\b/ })).toBeVisible();
  await expect(board.getByRole("link", { name: /\bnotes\b/ })).toBeVisible();

  // Select all counts every board project (all pages), delete asks first.
  await page.getByRole("button", { name: "select", exact: true }).click();
  await bar.getByRole("button", { name: /^Select all \d+$/ }).click();
  await expect(bar).toContainText("8 selected");
  await bar.getByRole("button", { name: "Delete…" }).click();
  await expect(page.getByText("Delete 8 projects?")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();

  // Escape leaves select mode; cards are links again.
  await page.keyboard.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(board.getByRole("link", { name: /\bcore\b/ })).toBeVisible();
});

test("purge in Settings removes deleted projects for good", async ({ page }) => {
  await page.goto("/#/");
  const board = page.getByRole("region", { name: "Projects" });
  await board.getByRole("link", { name: /\bcore\b/ }).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Delete project…" }).click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(board.getByRole("link", { name: /\bcore\b/ })).toHaveCount(0);

  // In-app navigation: a reload would reset the in-memory demo data.
  await page.getByRole("link", { name: "Settings" }).click();
  // core has 4 issues in the fixtures; nothing else was deleted.
  await expect(page.getByText(/Deleted projects:\s*1\s*· issues:\s*4/)).toBeVisible();
  await page.getByRole("button", { name: "Purge" }).click();
  await expect(page.getByText("Permanently remove 1 project and 4 issues?")).toBeVisible();
  await page.getByRole("alertdialog").getByRole("button", { name: "Purge" }).click();
  await expect(page.getByText("Purged 1 project and 4 issues")).toBeVisible();
  await expect(page.getByText(/Deleted projects:\s*0\s*· issues:\s*0/)).toBeVisible();
});

test("the board shows the app version under the feed", async ({ page }) => {
  const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
  await page.goto("/#/");
  await expect(page.getByText(`offline demo · v${version}`, { exact: true })).toBeVisible();
});

test("picking an issue in search scrolls to it and highlights it", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 420 });
  await page.goto("/#/");
  await page.locator("body").press("Meta+k");
  await page.getByPlaceholder("Search projects and issues…").fill("profile the cold");
  await page.getByRole("button", { name: /profile the cold start/ }).click();

  const row = page.locator("li[data-issue-id]").filter({ hasText: "profile the cold start" });
  await expect(row).toHaveAttribute("data-flash", "true");
  await expect(row).toBeInViewport();
  // The parameter is dropped once used, so a refresh won't jump again.
  await expect(page).not.toHaveURL(/issue=/);
  await expect(row).not.toHaveAttribute("data-flash", "true", { timeout: 4000 });
});

test("an issue in the recent feed opens its project scrolled to it", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 420 });
  await page.goto("/#/");
  await page.getByRole("link", { name: /profile the cold start/ }).click();
  const row = page.locator("li[data-issue-id]").filter({ hasText: "profile the cold start" });
  await expect(row).toBeInViewport();
});
