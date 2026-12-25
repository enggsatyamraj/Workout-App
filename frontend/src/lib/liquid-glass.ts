import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';

// Some iOS 26 betas report Liquid Glass without having the API, so both checks are needed.
export const liquidGlass = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
