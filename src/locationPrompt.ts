export interface LocationPromptSettings {
  geoAsked?: boolean;
  geoPromptDismissed?: boolean;
}

/** The home modal is a one-time first ask: hidden once answered, dismissed, or a fix exists. */
export function shouldShowLocationPrompt(settings: LocationPromptSettings, hasFix: boolean): boolean {
  if (hasFix) return false;
  if (settings.geoAsked) return false;
  if (settings.geoPromptDismissed) return false;
  return true;
}