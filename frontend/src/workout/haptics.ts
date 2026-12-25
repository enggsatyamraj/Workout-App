import * as Haptics from 'expo-haptics';

// Optional feedback: ignore devices that do not support it.
export const tapHaptic = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export const notifyHaptic = (type: Haptics.NotificationFeedbackType) => void Haptics.notificationAsync(type).catch(() => {});
