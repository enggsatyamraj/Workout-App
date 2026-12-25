/** The six corners of the radar chart, clockwise from the top. */
export const MUSCLE_GROUPS = ['Chest', 'Shoulders', 'Arms', 'Legs', 'Core', 'Back'] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

const members: Record<MuscleGroup, string[]> = {
  Chest: ['pectoralis_major', 'pectoralis_minor', 'serratus_anterior'],
  Shoulders: ['anterior_deltoid', 'lateral_deltoid', 'posterior_deltoid', 'infraspinatus', 'supraspinatus', 'subscapularis', 'teres_minor'],
  Arms: [
    'biceps_brachii', 'triceps_brachii', 'brachialis', 'brachioradialis',
    'forearm_flexors', 'forearm_extensors', 'forearm_pronators', 'forearm_supinators',
  ],
  Legs: [
    'gluteus_maximus', 'gluteus_medius', 'quadriceps', 'hamstrings', 'adductors', 'hip_flexors', 'deep_hip_rotators', 'tensor_fasciae_latae',
    'gastrocnemius', 'soleus', 'tibialis_anterior', 'tibialis_posterior', 'peroneals', 'foot_intrinsics',
  ],
  Core: ['rectus_abdominis', 'obliques', 'transverse_abdominis', 'diaphragm', 'pelvic_floor'],
  // Neck muscles count as back: they are trained and grouped with the traps
  Back: [
    'latissimus_dorsi', 'trapezius', 'rhomboids', 'teres_major', 'erector_spinae', 'quadratus_lumborum', 'levator_scapulae',
    'neck_extensors', 'deep_neck_flexors', 'sternocleidomastoid', 'scalenes',
  ],
};

export type Involvement = 'main' | 'assisting' | 'none';

/** The library says which muscles lead and which assist, not by how much, so there are only three levels. */
export function involvementOf(primary: string[], secondary: string[]): Record<MuscleGroup, Involvement> {
  const level = (group: MuscleGroup): Involvement => {
    const worked = (muscles: string[]) => muscles.some((muscle) => members[group].includes(muscle));
    return worked(primary) ? 'main' : worked(secondary) ? 'assisting' : 'none';
  };
  return Object.fromEntries(MUSCLE_GROUPS.map((group) => [group, level(group)])) as Record<MuscleGroup, Involvement>;
}
