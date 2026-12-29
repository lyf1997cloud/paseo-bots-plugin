import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { projectAvatar } from "../server/project-avatar.ts";

test("project avatars preserve the host's PNG bytes and stay scoped to one agent", async t => {
  const root = await mkdtemp(join(tmpdir(), "project-avatar-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dir = join(root, "project-avatars");
  await mkdir(dir);
  const id = randomUUID();
  const source = new URL("../assets/icon.png", import.meta.url);
  const bytes = await readFile(source);
  const path = join(dir, id + ".png");
  await writeFile(path, bytes);
  assert.equal(await projectAvatar(root, id), "data:image/png;base64," + bytes.toString("base64"));
  assert.equal(await projectAvatar(root, randomUUID()), null);
  assert.equal(await projectAvatar(root, "../project-avatars/" + id), null);
  await writeFile(path, bytes.subarray(0, 32));
  assert.equal(await projectAvatar(root, id), null);
  await writeFile(path, Buffer.alloc(512 * 1024 + 1));
  assert.equal(await projectAvatar(root, id), null);
  await rm(path);
  await symlink(source, path);
  assert.equal(await projectAvatar(root, id), null);
});
