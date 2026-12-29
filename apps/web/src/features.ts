import { resolveFeatures } from '@duangjai/core';

/** The release settings, plus anything DUANGJAI_FEATURES opened when this build was made. */
export const features = resolveFeatures(import.meta.env.VITE_FEATURES as string | undefined);
