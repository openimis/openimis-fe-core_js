const RIGHT_NAME_WORDS_SEPARATOR = "_";
const RIGHT_NAME_OMITTED_WORDS = ["gql", "mutation", "perms"];
const QUERY_STRING = "query";
const SEARCH_STRING = "search";
const WHITESPACE = " ";

const capitalizeFirstLetter = (string) => {
  return string
    .split(WHITESPACE)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(WHITESPACE);
};

export const formatRoleLabel = (moduleName = "", permName = "", addPrefix = false) => {
  const rightNameWords = permName
    .split(RIGHT_NAME_WORDS_SEPARATOR)
    .filter((word) => !RIGHT_NAME_OMITTED_WORDS.includes(word));

  const rightNameLabel = rightNameWords
    .map(capitalizeFirstLetter)
    .join(WHITESPACE)
    .replace(QUERY_STRING, SEARCH_STRING);
  const moduleNameLabel = moduleName.split(RIGHT_NAME_WORDS_SEPARATOR).map(capitalizeFirstLetter).join(WHITESPACE);

  return `${addPrefix ? "[No Translation] " : null} ${moduleNameLabel} | ${rightNameLabel}`;
};

const QUERY_WORD = /\bQuery\b/g;
const SEARCH_WORD = "Search";

/** `gql_query_families_perms` -> `Search Families`, for one row of the role rights lists. */
export const formatRightLabel = (permName = "") =>
  permName
    .split(RIGHT_NAME_WORDS_SEPARATOR)
    .filter((word) => word && !RIGHT_NAME_OMITTED_WORDS.includes(word))
    .map(capitalizeFirstLetter)
    .join(WHITESPACE)
    .replace(QUERY_WORD, SEARCH_WORD);

/** `social_protection` -> `Social Protection`, the heading of a module in those lists. */
export const formatModuleLabel = (moduleName = "") =>
  moduleName.split(RIGHT_NAME_WORDS_SEPARATOR).map(capitalizeFirstLetter).join(WHITESPACE);
