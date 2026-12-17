import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { useHistory } from "../helpers/history";
import { injectIntl } from "../helpers/i18n";
import { useModulesManager } from "../helpers/modules";
import { useToast } from "../helpers/ToastContext";
import {
  menuEntryMatchesLocationPath,
  getMenuText,
  prepareMenuEntries,
  ensureArray,
  flattenMenuLeaves,
} from "../helpers/utils";
import MainMenuContribution from "./generics/MainMenuContribution";
import GetIconComponent from "../helpers/icons";
import { getGrantedRights, selectCurrentUser } from "../helpers/rights";

function getMenus(modulesManager, key, rights, menuVariant, history, intl) {
  // Get backend overrides
  const backendMenuConfigs = modulesManager.getConf("fe-core", "menus", []);
  const routes = modulesManager.getRoutes();
  // get default entries
  const menuEntries = modulesManager.getMenuEntries();
  const unsortedMenuEntries = backendMenuConfigs.length > 0 ? backendMenuConfigs : menuEntries;
  // Copy each config: the originals are owned by the modulesManager (module contributions and the
  // backend `fe-core.menus` config) and are re-read on every render, so translating in place would
  // burn the resolved label over the i18n key and leave the menu stuck in the first language used.
  const preparedMenuConfigs = ensureArray(unsortedMenuEntries).map((config) => {
    // Default contributionKey to id (e.g. "individual.MainMenu"); override if specified
    const contributionKey = config.contributionKey || config.id;
    if (!config.entries && !config.submenus && !contributionKey) {
      console.warn(`Menu ${config.id} has no entries or submenus or valid contributionKey.`);
    }
    // `text` is the i18n key; `name` is only a fallback, since module contributions use it for an
    // internal identifier ("InsureeMainMenu") that is not a translation key.
    return { ...config, contributionKey, text: getMenuText(config.text || config.name, intl) };
  });
  // Sort by position (default 99 if missing; stable for duplicates)
  const sortedMenuConfigs = preparedMenuConfigs.sort((a, b) => (a.position || 99) - (b.position || 99));
  const mainMenuVariant = "icon_text";
  // Detect which top-level menu should be auto-expanded in drawer (matches current route against leaves)
  const activeMenuId = findActiveMenuId(sortedMenuConfigs, routes, modulesManager);

  // Process each menu config into a MainMenuContribution component
  const menuComponents = sortedMenuConfigs
    .filter((m) => m.text !== undefined)
    .map((config) => {
      const rawEntries = config.entries || config.submenus || [];
      const filteredEntries = prepareMenuEntries(rights, intl, rawEntries, routes, modulesManager);

      // Skip empty menus
      if (!filteredEntries.length) return null;

      // Resolve icon
      const IconComponent = GetIconComponent(config.icon);

      return (
        <MainMenuContribution
          key={config.id}
          mainMenuVariant={mainMenuVariant}
          menuVariant={menuVariant}
          header={config.text}
          menuId={config.id}
          modulesManager={modulesManager}
          rights={rights}
          history={history}
          entries={filteredEntries}
          icon={IconComponent}
          isInitiallyOpen={menuVariant === "Drawer" && config.id === activeMenuId}
        />
      );
    })
    .filter(Boolean);

  return menuComponents;
}

const findActiveMenuId = (menuConfigs, routes = null, modulesManager = null) => {
  if (!Array.isArray(menuConfigs)) return null;
  for (const menuConfig of menuConfigs) {
    const rawLeaves = flattenMenuLeaves(
      ensureArray(menuConfig.entries).concat(ensureArray(menuConfig.submenus)),
      modulesManager,
    );
    if (rawLeaves.some((leaf) => menuEntryMatchesLocationPath(leaf, routes))) {
      return menuConfig.id;
    }
  }
  return null;
};

const MainMenuBar = ({ children = null, contributionKey, reverse = false, menuVariant, intl, ...delegated }) => {
  const modulesManager = useModulesManager();
  const toast = useToast();
  const history = useHistory();
  // a menu entry is a navigation level gate: a right the user only holds where they are
  // linked (the UBA bag) shows it too, as PermissionCheck opens its route (docs/rights.md)
  const user = useSelector(selectCurrentUser);
  const rights = useMemo(() => getGrantedRights({ user, anywhere: true }), [user]);
  const components = useMemo(() => {
    const comps = getMenus(modulesManager, contributionKey, rights, menuVariant, history, intl);
    if (reverse) {
      comps.reverse();
    }
    return comps;
  }, [contributionKey, reverse, rights, menuVariant, history, intl]);

  return (
    <>
      {children}
      {components.map((item, idx) => {
        // Already a rendered React element (from fe-core.menus configs)
        if (React.isValidElement(item)) {
          return React.cloneElement(item, {
            key: `${contributionKey}_${idx}`,
            menuVariant,
            ...delegated,
          });
        }
        // Component reference (from old-style core.MainMenu)
        const Comp = item;
        return <Comp key={`${contributionKey}_${idx}`} menuVariant={menuVariant} {...delegated} />;
      })}
    </>
  );
};

export default injectIntl(MainMenuBar);
