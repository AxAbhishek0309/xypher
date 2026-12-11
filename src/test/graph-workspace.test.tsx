import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GraphWorkspace } from "../components/graph/GraphWorkspace";
import Playground from "../features/Playground";
import { sampleGraph, sampleRepository } from "../data/sampleRepo";

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>(
    "@tanstack/react-router",
  );
  return {
    ...actual,
    Link: ({ to, children, ...rest }: any) => (
      <a href={typeof to === "string" ? to : "#"} {...rest}>
        {children}
      </a>
    ),
  };
});

describe("GraphWorkspace visualization & inspector interactions", () => {
  it("renders all 6 visualization modes and preserves selected file across mode switches", () => {
    render(<GraphWorkspace graph={sampleGraph} repository={sampleRepository} />);

    // Architecture mode active by default
    expect(screen.getByTestId("mode-architecture")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("graph-counts")).toHaveTextContent("28 / 28 files · 41 / 41 dependencies");

    // Select App.jsx in Architecture View
    fireEvent.click(screen.getByTestId("node-App.jsx"));
    expect(screen.getByTestId("inspector-file-name")).toHaveTextContent("App.jsx");
    expect(screen.getByTestId("inspector-file-path")).toHaveTextContent("src/App.jsx");
    expect(screen.getByTestId("inspector-incoming-count")).toHaveTextContent("2");
    expect(screen.getByTestId("inspector-outgoing-count")).toHaveTextContent("4");
    expect(screen.getByTestId("inspector-cycle-status")).toHaveTextContent("In circular dependency");

    // Switch to Network View -> selection preserved
    fireEvent.click(screen.getByTestId("mode-network"));
    expect(screen.getByTestId("mode-network")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("inspector-file-name")).toHaveTextContent("App.jsx");

    // Switch to Radial View -> root selector exists and selection preserved
    fireEvent.click(screen.getByTestId("mode-radial"));
    expect(screen.getByLabelText("Root file")).toBeInTheDocument();
    expect(screen.getByTestId("inspector-file-name")).toHaveTextContent("App.jsx");

    // Switch to Module View -> folder groups present
    fireEvent.click(screen.getByTestId("mode-module"));
    expect(screen.getByTestId("module-src/services")).toBeInTheDocument();

    // Switch to Dependency Matrix -> derived edges and cell selection
    fireEvent.click(screen.getByTestId("mode-matrix"));
    const cell = screen.getByTestId("matrix-cell-authService.js-store.js");
    fireEvent.click(cell);
    expect(screen.getByTestId("matrix-selected-link")).toHaveTextContent("authService.js");
    expect(screen.getByTestId("matrix-selected-link")).toHaveTextContent("store.js");
    expect(screen.getByTestId("inspector-file-name")).toHaveTextContent("authService.js");

    // Switch to Codebase Treemap -> folder hierarchy and drill-down
    fireEvent.click(screen.getByTestId("mode-treemap"));
    const servicesFolder = screen.getByTestId("treemap-folder-src/services");
    expect(servicesFolder).toBeInTheDocument();
    fireEvent.click(within(servicesFolder).getByRole("button"));
    expect(screen.getByText("Parent level")).toBeInTheDocument();
    expect(screen.getByTestId("treemap-file-api.js")).toBeInTheDocument();

    // Click file in treemap to select
    fireEvent.click(screen.getByTestId("treemap-file-api.js"));
    expect(screen.getByTestId("inspector-file-name")).toHaveTextContent("api.js");
  });

  it("supports clicking related files in inspector, closing/clearing, search, category filter, focus mode, and cycle focus", () => {
    render(<GraphWorkspace graph={sampleGraph} repository={sampleRepository} />);

    // Cycle analysis shows both detected sample cycles
    expect(screen.getByTestId("cycle-summary")).toHaveTextContent("2 detected cycles");
    expect(screen.getByTestId("cycle-chain-cycle-1")).toHaveTextContent(
      "App.jsx → Router.jsx → Dashboard.jsx → Analytics.jsx → App.jsx",
    );
    expect(screen.getByTestId("cycle-chain-cycle-2")).toHaveTextContent(
      "authService.js → store.js → useAuth.js → authService.js",
    );

    // Focus cycle 2
    fireEvent.click(screen.getByTestId("focus-cycle-cycle-2"));
    expect(screen.getByTestId("inspector-file-name")).toHaveTextContent("authService.js");

    // Click related file inside inspector outgoing list -> store.js
    const outgoingList = screen.getByTestId("inspector-outgoing-list");
    fireEvent.click(within(outgoingList).getByText("store.js"));
    expect(screen.getByTestId("inspector-file-name")).toHaveTextContent("store.js");

    // Focus mode isolates connected nodes
    fireEvent.click(screen.getByTestId("toggle-focus"));
    expect(screen.getByTestId("graph-counts")).toHaveTextContent("4 / 28 files");

    // Clear selection & filters
    fireEvent.click(screen.getByTestId("clear-selection"));
    expect(screen.getByTestId("graph-counts")).toHaveTextContent("28 / 28 files");
    expect(screen.getByText("Select a file")).toBeInTheDocument();

    // Category filter
    fireEvent.change(screen.getByLabelText("Category filter"), { target: { value: "service" } });
    expect(screen.getByTestId("graph-counts")).toHaveTextContent("5 / 28 files");

    // Search files
    fireEvent.change(screen.getByLabelText("Category filter"), { target: { value: "all" } });
    fireEvent.change(screen.getByLabelText("Search files"), { target: { value: "Router" } });
    expect(screen.getByTestId("node-Router.jsx")).toHaveClass("search-match");

    // Close inspector and reopen via toolbar toggle
    fireEvent.click(screen.getByTestId("inspector-close"));
    expect(screen.queryByTestId("file-inspector")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("toggle-inspector"));
    expect(screen.getByTestId("file-inspector")).toBeInTheDocument();
  });

  it("renders public Playground without auth and clearly labels sample repository data", () => {
    render(<Playground />);
    expect(screen.getByTestId("sample-data-badge")).toHaveTextContent(
      "DEMO REPOSITORY — SAMPLE DATA",
    );
    expect(screen.getByTestId("graph-counts")).toHaveTextContent(
      "28 / 28 files · 41 / 41 dependencies",
    );
  });
});
