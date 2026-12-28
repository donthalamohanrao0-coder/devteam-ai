import type { SettingsUpdateInput } from "@/lib/validation/admin";
import { readBody } from "@/server/lib/body";
import { ok, route } from "@/server/lib/http";
import { getSettings, updateSettings } from "@/server/services/settings";

export const dynamic = "force-dynamic";

export const GET = route(async () => ok(await getSettings()));

export const PATCH = route(async (request) =>
  ok(await updateSettings(await readBody<SettingsUpdateInput>(request))),
);
