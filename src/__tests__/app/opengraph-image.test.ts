// @vitest-environment node
import { expect, it } from "vitest";
import OpenGraphImage, { alt, contentType, size } from "@/app/opengraph-image";

it("generates a 1200 by 630 PNG preview for Workshop KMTETI", async () => {
  const image = OpenGraphImage();
  const png = new DataView(await image.arrayBuffer());

  expect(alt).toBe("Workshop KMTETI");
  expect(contentType).toBe("image/png");
  expect(image.headers.get("content-type")).toBe(contentType);
  expect(png.getUint32(0)).toBe(0x89504e47);
  expect(size).toEqual({ width: 1200, height: 630 });
  expect(png.getUint32(16)).toBe(size.width);
  expect(png.getUint32(20)).toBe(size.height);
});
