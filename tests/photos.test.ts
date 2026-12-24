import { expect, it, vi } from "vitest";
import { movePhoto, removePhoto } from "@/app/dashboard/actions";
import { requireMerchant } from "@/lib/dashboard/access";
import { adminDb } from "@/lib/db/admin";
import { ownedPhotos } from "@/lib/merchants/schema";

vi.mock("@/lib/dashboard/access", () => ({ requireMerchant: vi.fn() }));
vi.mock("@/lib/db/admin", () => ({ adminDb: vi.fn() }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));

const id = crypto.randomUUID();
const file = "abcdefghijklmnop.jpg";
const photo = (path: string) => ({ path, src: "/demo/coffee.svg", alt: { zh: "图", en: "photo" } });

it.each([crypto.randomUUID() + "/" + file, id + "/../" + file, id + "/x/" + file,
  id + "/%2e%2e%2f" + file, id + "/a\\" + file, id + "/" + file + ".html"])(
  "rejects foreign and malformed paths before modifying storage or the row: %s", async (path) => {
    const from = vi.fn();
    vi.mocked(requireMerchant).mockResolvedValue({ row: { id, photos: [photo(path)] }, db: { from } } as never);
    await expect(removePhoto("shop", 0)).rejects.toThrow();
    await expect(movePhoto("shop", 0, 1)).rejects.toThrow();
    expect(from).not.toHaveBeenCalled();
    expect(adminDb).not.toHaveBeenCalled();
  });

it("checks the storage result for an owned key", async () => {
  const path = id + "/" + file;
  const photos = ownedPhotos(id, [photo(path)]);
  const query = { update: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(), single: async () => ({ data: { id } }) };
  vi.mocked(requireMerchant).mockResolvedValue({ row: { id, photos }, db: { from: () => query } } as never);
  const remove = vi.fn(async () => ({ error: {} }));
  vi.mocked(adminDb).mockReturnValue({ storage: { from: () => ({ remove }) } } as never);
  await expect(removePhoto("shop", 0)).rejects.toThrow("storage deletion failed");
  expect(remove).toHaveBeenCalledWith([path]);
});
