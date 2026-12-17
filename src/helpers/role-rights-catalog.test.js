import { describe, expect, it } from "vitest";

import {
  buildRightsCatalog,
  groupByModule,
  matchesRightsFilter,
  uniqueRightIds,
  unknownRightEntry,
} from "./role-rights-catalog";
import { formatModuleLabel, formatRightLabel } from "./role-label-formatter";

const MODULE_PERMISSIONS = [
  {
    moduleName: "policy",
    permissions: [
      { permsName: "gql_query_policies_perms", permsValue: "101201" },
      { permsName: "gql_query_policies_by_family_perms", permsValue: "101201" },
      { permsName: "gql_mutation_create_policies_perms", permsValue: "101202" },
    ],
  },
  {
    moduleName: "insuree",
    permissions: [{ permsName: "gql_query_families_perms", permsValue: "101001" }],
  },
];

describe("buildRightsCatalog", () => {
  it("lists each right id once, with every setting using it", () => {
    const catalog = buildRightsCatalog(MODULE_PERMISSIONS);
    expect(catalog.map((entry) => entry.id)).toEqual([101001, 101201, 101202]);
    const policies = catalog.find((entry) => entry.id === 101201);
    expect(policies.module).toBe("policy");
    expect(policies.labels).toEqual(["Search Policies", "Search Policies By Family"]);
  });

  it("prefers the translation when there is one", () => {
    const catalog = buildRightsCatalog(MODULE_PERMISSIONS, (module, perms) =>
      perms === "gql_query_families_perms" ? "Families: search" : null,
    );
    expect(catalog[0].labels).toEqual(["Families: search"]);
  });
});

describe("matchesRightsFilter", () => {
  const catalog = buildRightsCatalog(MODULE_PERMISSIONS);
  const ids = (filter) => catalog.filter((entry) => matchesRightsFilter(entry, filter)).map((entry) => entry.id);

  it("matches word prefixes of the module, label and id", () => {
    expect(ids("insuree fam")).toEqual([101001]);
    expect(ids("polic add")).toEqual([101202]);
    expect(ids("1012")).toEqual([101201, 101202]);
  });

  it("matches singular and plural", () => {
    // the families query, and the policies of a family
    expect(ids("family")).toEqual([101001, 101201]);
  });

  it("keeps everything for an empty filter", () => {
    expect(ids("")).toHaveLength(3);
  });
});

describe("helpers", () => {
  it("uniqueRightIds drops blanks and duplicates, as numbers", () => {
    expect(uniqueRightIds(["1", 1, null, "", 2, "x"])).toEqual([1, 2]);
  });

  it("groupByModule keeps the order", () => {
    const groups = groupByModule([
      { id: 1, module: "a" },
      { id: 2, module: "a" },
      { id: 3, module: "b" },
    ]);
    expect(groups.map((group) => [group.module, group.entries.length])).toEqual([
      ["a", 2],
      ["b", 1],
    ]);
  });

  it("unknownRightEntry stays searchable by id", () => {
    expect(matchesRightsFilter(unknownRightEntry(999001, "Other"), "999")).toBe(true);
  });

  it("formats right and module labels", () => {
    expect(formatRightLabel("gql_query_insurees_perms")).toBe("Search Insurees");
    expect(formatModuleLabel("social_protection")).toBe("Social Protection");
  });
});
