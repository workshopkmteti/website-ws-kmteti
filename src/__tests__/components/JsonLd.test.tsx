import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import JsonLd from "@/components/JsonLd";

it("escapes script delimiters without changing the parsed JSON-LD", () => {
  const data = { name: "</script><script>injected</script>" };
  const html = renderToStaticMarkup(<JsonLd data={data} />);
  const page = new DOMParser().parseFromString(html, "text/html");
  const scripts = page.querySelectorAll("script");

  expect(scripts).toHaveLength(1);
  expect(scripts[0].type).toBe("application/ld+json");
  expect(scripts[0].textContent).toContain("\\u003c");
  expect(JSON.parse(scripts[0].textContent)).toEqual(data);
});
