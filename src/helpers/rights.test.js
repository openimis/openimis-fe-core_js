import { afterEach, describe, expect, it } from "vitest";

import {
  getGrantedRights,
  getUserBusinessAccessReferences,
  hasAnyPerms,
  hasAnyPermsInRange,
  hasBusinessAccess,
  hasPerms,
  hasPermsAnywhere,
  hasUserLinkType,
  normalizeAccessRequirements,
  registerRightsStore,
  setCurrentUser,
} from "./rights";

const HF_UUID = "6C1F0B2A-0000-4000-8000-000000000001";

const user = (overrides = {}) => ({
  id: "u-1",
  i_user: { rights: [101101], uba_rights: [111001, 111002] },
  business_accesses: [
    {
      content_type: "location.healthfacility",
      object_id: "17",
      object_uuid: HF_UUID,
      link_type: "CLAIM_ADMIN",
      active: true,
    },
  ],
  ...overrides,
});

const storeOf = (state) => ({ getState: () => state });

afterEach(() => {
  registerRightsStore(null);
  setCurrentUser(null);
});

describe("hasPerms: the global bag", () => {
  it("grants a right of the global bag, numbers and strings alike", () => {
    expect(hasPerms(101101, { user: user() })).toBe(true);
    expect(hasPerms("101101", { user: user() })).toBe(true);
  });

  it("does not grant a UBA-only right without a business map", () => {
    expect(hasPerms(111001, { user: user() })).toBe(false);
  });

  it("requires every right, unless asked for any", () => {
    expect(hasPerms([101101, 999], { user: user() })).toBe(false);
    expect(hasAnyPerms([101101, 999], { user: user() })).toBe(true);
  });

  it("grants an empty list of rights", () => {
    expect(hasPerms([], { user: null })).toBe(true);
  });

  it("takes the global bag from `rights` when the caller holds it", () => {
    expect(hasPerms(5, { user: user(), rights: [5] })).toBe(true);
  });

  it("lets an administrator through", () => {
    expect(hasPerms(424242, { user: { is_imis_admin: true } })).toBe(true);
    expect(hasPerms(424242, { user: { is_superuser: true } })).toBe(true);
  });
});

describe("hasPerms: the UBA branch", () => {
  it("grants a UBA right on an object the user is linked to", () => {
    expect(hasPerms(111001, { user: user(), accessRequirements: ["location.healthfacility", HF_UUID] })).toBe(true);
  });

  it("matches the object by pk or uuid, the uuid case insensitively", () => {
    expect(hasPerms(111001, { user: user(), accessRequirements: ["location.healthfacility", "17"] })).toBe(true);
    expect(
      hasPerms(111001, { user: user(), accessRequirements: ["location.healthfacility", HF_UUID.toLowerCase()] }),
    ).toBe(true);
  });

  it("refuses on another object, or another model", () => {
    expect(hasPerms(111001, { user: user(), accessRequirements: ["location.healthfacility", "18"] })).toBe(false);
    expect(hasPerms(111001, { user: user(), accessRequirements: ["location.location", "17"] })).toBe(false);
  });

  it("honours the credential the map demands", () => {
    const options = (linkTypes) => ({ user: user(), accessRequirements: ["location.healthfacility", "17", linkTypes] });
    expect(hasPerms(111001, options("CLAIM_ADMIN"))).toBe(true);
    expect(hasPerms(111001, options(["OTHER", "CLAIM_ADMIN"]))).toBe(true);
    expect(hasPerms(111001, options("OTHER"))).toBe(false);
    // link type codes are registry keys: matched verbatim
    expect(hasPerms(111001, options("claim_admin"))).toBe(false);
  });

  it("accepts a map without model when it names a credential, never one naming neither", () => {
    expect(hasPerms(111001, { user: user(), accessRequirements: [null, "17", "CLAIM_ADMIN"] })).toBe(true);
    expect(hasPerms(111001, { user: user(), accessRequirements: [null, "17"] })).toBe(false);
    expect(hasPerms(111001, { user: user(), accessRequirements: { objectId: "17", linkTypes: "CLAIM_ADMIN" } })).toBe(
      true,
    );
  });

  it("evaluates a list of maps as OR", () => {
    const accessRequirements = [
      ["location.healthfacility", "99"],
      ["location.healthfacility", "17"],
    ];
    expect(hasPerms(111001, { user: user(), accessRequirements })).toBe(true);
  });

  it("ignores inactive links", () => {
    const inactive = user({
      business_accesses: [{ content_type: "location.healthfacility", object_id: "17", link_type: "X", active: false }],
    });
    expect(hasPerms(111001, { user: inactive, accessRequirements: ["location.healthfacility", "17"] })).toBe(false);
  });

  it("does not let a link grant a right absent from the UBA bag", () => {
    expect(hasPerms(123456, { user: user(), accessRequirements: ["location.healthfacility", "17"] })).toBe(false);
  });

  it("returns the granted rights as written, deduplicated", () => {
    const granted = getGrantedRights({ user: user(), rights: [1, "1", 2], anywhere: true });
    expect(granted).toEqual([1, 2, 111001, 111002]);
  });
});

describe("hasPermsAnywhere: the navigation level check", () => {
  it("counts the UBA bag without any link", () => {
    expect(hasPermsAnywhere(111001, { user: user() })).toBe(true);
    expect(hasPermsAnywhere(424242, { user: user() })).toBe(false);
  });

  it("covers ranges too", () => {
    expect(hasAnyPermsInRange(111000, 111999, { user: user() })).toBe(false);
    expect(hasAnyPermsInRange(111000, 111999, { user: user(), anywhere: true })).toBe(true);
    expect(hasAnyPermsInRange(101100, 101199, { user: user() })).toBe(true);
  });
});

describe("the current user", () => {
  it("is read from the registered store, links included", () => {
    const current = { id: "u-1", i_user: { rights: [], uba_rights: [111001] } };
    registerRightsStore(
      storeOf({
        core: {
          user: current,
          userBusinessAccesses: [
            { businessObjectModel: "location.healthfacility", objectId: "17", linkType: "CLAIM_ADMIN", active: true },
          ],
        },
      }),
    );
    expect(hasPerms(111001, { accessRequirements: ["location.healthfacility", "17"] })).toBe(true);
    expect(hasUserLinkType(undefined, "CLAIM_ADMIN")).toBe(true);
    expect(getUserBusinessAccessReferences(undefined, "CLAIM_ADMIN")).toEqual([
      { model: "location.healthfacility", objectId: "17" },
    ]);
  });

  it("never lends the current user's links to another user", () => {
    registerRightsStore(
      storeOf({
        core: {
          user: { id: "u-1" },
          userBusinessAccesses: [{ businessObjectModel: "location.healthfacility", objectId: "17", linkType: "X" }],
        },
      }),
    );
    const other = { id: "u-2", i_user: { rights: [], uba_rights: [111001] } };
    expect(hasBusinessAccess(["location.healthfacility", "17"], { user: other })).toBe(false);
  });

  it("falls back to setCurrentUser without a store", () => {
    setCurrentUser(user());
    expect(hasPerms(101101)).toBe(true);
  });
});

describe("normalizeAccessRequirements", () => {
  it("reads the array and the object forms, and skips maps without object", () => {
    expect(
      normalizeAccessRequirements([
        ["Location.HealthFacility", "ABC", "CLAIM_ADMIN"],
        { contentType: { appLabel: "location", model: "location" }, uuid: "x" },
        ["location.location", null],
      ]),
    ).toEqual([
      { model: "location.healthfacility", ref: "abc", linkTypes: ["CLAIM_ADMIN"] },
      { model: "location.location", ref: "x", linkTypes: [] },
    ]);
  });
});
