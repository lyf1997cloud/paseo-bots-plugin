import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { avatarDimensions } from "../shared/avatar.ts";

export async function projectAvatar(root: string, agentId: string): Promise<string | null> {
  if (!z.uuid().safeParse(agentId).success) return null;
  const path = join(root, "project-avatars", agentId + ".png");
  try {
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const stat = await file.stat();
      if (!stat.isFile() || stat.size > 512 * 1024) return null;
      const uri = "data:image/png;base64," + (await file.readFile()).toString("base64");
      return avatarDimensions(uri).every(n => n > 0 && n <= 2048) ? uri : null;
    } finally {
      await file.close();
    }
  } catch {
    // The shortcut still works when the optional local image is missing or invalid.
    return null;
  }
}
