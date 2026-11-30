/**
 * Where a setting's value comes from (GAP-040, decision 135). `inherited`:
 * the system's value, which the site has not changed. `overridden`: the
 * site's own, which Reset to default gives back to the system's.
 */
export type KozmosSettingsRowState = "inherited" | "overridden";
