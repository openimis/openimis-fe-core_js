import { describe, expect, it } from "vitest";
import { RSAA } from "redux-api-middleware";

import { fetchCustomFilter } from "./actions";

/** Runs the thunks against a dispatch that records the API call instead of making it. */
const queryRequested = async () => {
  const calls = [];
  const getState = () => ({ core: {} });
  const dispatch = (action) => {
    if (typeof action === "function") return action(dispatch, getState);
    if (action?.[RSAA]) calls.push(action[RSAA]);
    return Promise.resolve({});
  };
  await fetchCustomFilter(['moduleName: "registry"', 'objectTypeName: "Household"'])(dispatch);
  return JSON.parse(calls[0].body).query;
};

describe("fetchCustomFilter", () => {
  it("requests the options of each possible filter, with their value and label", async () => {
    expect(await queryRequested()).toMatch(/possibleFilters\s*{[^}]*options\s*{\s*value\s*,?\s*label\s*}/);
  });

  it("still requests field, filter and type", async () => {
    expect(await queryRequested()).toMatch(/possibleFilters\s*{\s*field\s*,\s*filter\s*,\s*type\b/);
  });
});
