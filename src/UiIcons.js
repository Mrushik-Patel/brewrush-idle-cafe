// Original BrewRush interface artwork. IDs are restricted to the local sprite.
const known = new Set(['coin','gem','espresso','staff','upgrades','cities','shop','cup','iced_latte','croissant','matcha','frappe','desserts','beans','machines','seating','decor','waiter','cashier','manager','cart','cafe','plane','beach','boost','gear','camera','empire','gift','video','moon','shield','phone','factory']);
export function uiIcon(name) {
  const id = known.has(name) ? name : 'cup';
  return `<svg class="ui-icon" aria-hidden="true" focusable="false" viewBox="0 0 64 64"><use href="./assets/ui/icons.svg#${id}"></use></svg>`;
}
export function stationIcon(id) { return uiIcon(id === 'espresso' ? 'cup' : id); }
export const locationIcon = id => uiIcon(({street_cart:'cart',cozy_cafe:'cafe',airport_lounge:'plane',rooftop_cafe:'cities',beach_resort:'beach'})[id] || 'cities');
export const staffIcon = id => uiIcon(id === 'barista' ? 'staff' : id);
export const propertyIcon = id => uiIcon(({prop_street:'cart',prop_mall:'cafe',prop_airport:'plane',prop_downtown:'cities',prop_resort:'beach'})[id] || 'cities');
