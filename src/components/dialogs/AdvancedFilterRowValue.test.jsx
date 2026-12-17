import React from "react";
import { describe, expect, it, vi } from "vitest";

// The package barrel imports itself; take the real helper from the module that defines it.
vi.mock("@openimis/fe-core", async () => {
  const modules = await vi.importActual("../../helpers/modules");
  return { withModulesManager: modules.default };
});

const { default: AdvancedFilterRowValue } = await import("./AdvancedFilterRowValue");
const { fireEvent, renderWithProviders, screen, within } = await import("../../testing");

const CUSTOM_FILTERS = [
  { field: "notes", filter: ["icontains"], type: "string", options: null },
  {
    field: "residence",
    filter: ["iexact"],
    type: "string",
    options: [
      { value: "1", label: "Rural" },
      { value: "2", label: "Urban" },
    ],
  },
  { field: "active", filter: ["exact"], type: "boolean" },
  { field: "income", filter: ["gte"], type: "integer" },
];

const CHOSEN = {
  notes: { field: "notes", filter: "icontains", type: "string", value: "" },
  residence: { field: "residence", filter: "iexact", type: "string", value: "" },
  active: { field: "active", filter: "exact", type: "boolean", value: "" },
  income: { field: "income", filter: "gte", type: "integer", value: "" },
};

const renderRow = (field, currentFilter = {}) => {
  const setCurrentFilter = vi.fn();
  const setFilters = vi.fn();
  const current = { ...CHOSEN[field], ...currentFilter };
  const view = renderWithProviders(
    <AdvancedFilterRowValue
      customFilters={CUSTOM_FILTERS}
      currentFilter={current}
      setCurrentFilter={setCurrentFilter}
      index={0}
      filters={[current]}
      setFilters={setFilters}
    />,
  );
  return { ...view, setCurrentFilter, setFilters };
};

// The field and filter pickers are selects too: the value input is the last control of the row.
const valueControl = () => screen.getAllByRole("combobox").at(-1);

describe("AdvancedFilterRowValue", () => {
  it("offers the options of a field as a list of labels", () => {
    renderRow("residence");

    fireEvent.mouseDown(valueControl());

    const list = within(screen.getByRole("listbox"));
    expect(list.getAllByRole("option").map((o) => o.textContent)).toEqual(["Rural", "Urban"]);
  });

  it("sends the code of the chosen option, not its label", () => {
    const { setCurrentFilter, setFilters } = renderRow("residence");

    fireEvent.mouseDown(valueControl());
    fireEvent.click(within(screen.getByRole("listbox")).getByText("Urban"));

    expect(setCurrentFilter).toHaveBeenCalledWith(expect.objectContaining({ field: "residence", value: "2" }));
    const rows = setFilters.mock.calls[0][0]([{}]);
    expect(rows[0]).toEqual(expect.objectContaining({ field: "residence", filter: "iexact", value: "2" }));
  });

  it("shows the label of the code already chosen", () => {
    renderRow("residence", { value: "1" });

    expect(valueControl()).toHaveTextContent("Rural");
  });

  it("keeps a text box for a string field without options", () => {
    renderRow("notes");

    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(screen.queryByText("Rural")).not.toBeInTheDocument();
  });

  it("keeps a text box for a field whose options list is empty", () => {
    CUSTOM_FILTERS.push({ field: "empty", filter: ["iexact"], type: "string", options: [] });
    try {
      renderRow("notes", { field: "empty", filter: "iexact" });

      expect(screen.getByRole("textbox")).toBeInTheDocument();
    } finally {
      CUSTOM_FILTERS.pop();
    }
  });

  it("keeps True and False for a boolean field without options", () => {
    renderRow("active");

    fireEvent.mouseDown(valueControl());

    const list = within(screen.getByRole("listbox"));
    expect(list.getAllByRole("option").map((o) => o.textContent)).toEqual(["True", "False"]);
  });

  it("keeps a number input for an integer field without options", () => {
    renderRow("income");

    expect(document.querySelector(".numberInput input")).toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
  });
});
