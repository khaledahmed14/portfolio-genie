// Same defaults as the frontend's DEFAULT_CONFIG, so a portfolio created without
// a config (for example from Postman) still behaves like one made in the UI.
const DEFAULT_COLORS = Object.freeze({
  primaryColor: "#F59E0B",
  secondaryColor: "#0EA5E9",
  backgroundColor: "#0B0F19",
});

const DEFAULT_CONFIG = Object.freeze({
  sections: [
    { id: 1, title: "Hero / Intro", enabled: true },
    { id: 2, title: "About Me", enabled: true },
    { id: 3, title: "Featured GitHub Projects", enabled: true },
    { id: 4, title: "Work Experience", enabled: true },
    { id: 5, title: "Technical Skills Grid", enabled: true },
    { id: 6, title: "Contact & Social Links", enabled: true },
  ],
  projectCount: 6,
  toggles: { showStars: true, showBadges: true, showContactForm: true, darkByDefault: true },
  ...DEFAULT_COLORS,
});

function withConfigDefaults(config) {
  const c = config && typeof config === "object" ? config : {};
  return {
    sections: Array.isArray(c.sections) && c.sections.length ? c.sections : DEFAULT_CONFIG.sections.map((s) => ({ ...s })),
    projectCount: Number.isInteger(c.projectCount) ? c.projectCount : DEFAULT_CONFIG.projectCount,
    toggles: { ...DEFAULT_CONFIG.toggles, ...(c.toggles || {}) },
    primaryColor: c.primaryColor || DEFAULT_COLORS.primaryColor,
    secondaryColor: c.secondaryColor || DEFAULT_COLORS.secondaryColor,
    backgroundColor: c.backgroundColor || DEFAULT_COLORS.backgroundColor,
  };
}

module.exports = { DEFAULT_CONFIG, DEFAULT_COLORS, withConfigDefaults };