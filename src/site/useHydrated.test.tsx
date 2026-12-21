import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useHydrated } from "./useHydrated";

function Probe() {
  return <p>{useHydrated() ? "browser" : "prerendered"}</p>;
}

describe("useHydrated", () => {
  it("is false when prerendering", () => {
    expect(renderToString(<Probe />)).toContain("prerendered");
  });

  it("hydrates prerendered HTML without a mismatch, then turns true", async () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(<Probe />);
    document.body.appendChild(container);
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(container, <Probe />, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.textContent).toBe("browser");
    container.remove();
  });

  it("is true straight away for a client-side render", () => {
    render(<Probe />);
    expect(screen.getByText("browser")).toBeInTheDocument();
  });
});
