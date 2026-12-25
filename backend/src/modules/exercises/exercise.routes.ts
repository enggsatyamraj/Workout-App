import { Router } from 'express';
import type { PipelineStage } from 'mongoose';
import { z } from 'zod';
import { notFound } from '../../lib/http-error.js';
import { validate } from '../../lib/validate.js';
import { Exercise, foldText } from './exercise.model.js';
import { BODY_PARTS } from './exercise.schema.js';

const listQuery = z.strictObject({
  q: z.string().max(80).default(''),
  bodyPart: z.enum(BODY_PARTS).optional(),
  equipment: z.string().regex(/^[a-z0-9_]{1,60}$/).optional(),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});
const idParam = z.string().regex(/^[a-z0-9-]{1,120}$/, 'Invalid exercise id.');

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LIST_FIELDS = { _id: 0, id: '$_id', name: 1, bodyPart: 1, equipment: 1, primaryMuscles: 1, loggingType: 1, media: { kind: 1, url: 1 } };

export const exerciseRoutes = Router();

exerciseRoutes.get('/', async (req, res) => {
  const { q, bodyPart, equipment, offset, limit } = validate(listQuery, req.query);
  const term = foldText(q);
  const words = term.split(' ').filter(Boolean).slice(0, 8);

  const pipeline: PipelineStage[] = [
    {
      $match: {
        ...(bodyPart && { bodyPart }),
        ...(equipment && { equipment }),
        ...(words.length && { $and: words.map((word) => ({ searchText: { $regex: `(^| )${escapeRegex(word)}` } })) }),
      },
    },
  ];
  if (words.length) {
    // Best match first: exact name or alias, then the phrase in the name, then in an alias,
    // then the words in any order. Well-known lifts have the most aliases, so they win ties.
    const names = { $split: ['$searchText', ' | '] };
    const phrase = { $literal: ` ${term}` };
    const hasPhrase = (text: object | string) => ({ $gte: [{ $indexOfCP: [{ $concat: [' ', text] }, phrase] }, 0] });
    pipeline.push(
      {
        $set: {
          rank: {
            $switch: {
              branches: [
                { case: { $in: [{ $literal: term }, names] }, then: 3 },
                { case: hasPhrase({ $first: names }), then: 2 },
                { case: hasPhrase('$searchText'), then: 1 },
              ],
              default: 0,
            },
          },
          aliasCount: { $size: names },
          nameLength: { $strLenCP: '$name' },
        },
      },
      { $sort: { rank: -1, aliasCount: -1, nameLength: 1, _id: 1 } },
    );
  } else {
    // Browsing: illustrated exercises first, then the plainest names.
    pipeline.push(
      { $set: { rank: { $gt: ['$media', null] }, nameLength: { $strLenCP: '$name' } } },
      { $sort: { rank: -1, nameLength: 1, _id: 1 } },
    );
  }
  // One extra row tells us whether another page exists.
  pipeline.push({ $skip: offset }, { $limit: limit + 1 }, { $project: LIST_FIELDS });

  const rows = await Exercise.aggregate(pipeline);
  res.json({ items: rows.slice(0, limit), nextOffset: rows.length > limit ? offset + limit : null });
});

exerciseRoutes.get('/:id', async (req, res) => {
  const id = validate(idParam, req.params.id);
  const exercise = await Exercise.findById(id).lean();
  if (!exercise) throw notFound('Exercise');

  const { _id, regressions, progressions, alternatives, ...rest } = exercise;
  const relatedIds = [...regressions, ...progressions, ...alternatives];
  const related = await Exercise.aggregate([{ $match: { _id: { $in: relatedIds } } }, { $project: LIST_FIELDS }]);
  const byId = new Map(related.map((item) => [item.id, item]));
  const pick = (ids: string[]) => ids.flatMap((relatedId) => byId.get(relatedId) ?? []);

  res.json({
    exercise: {
      id: _id,
      ...rest,
      regressions: pick(regressions),
      progressions: pick(progressions),
      alternatives: pick(alternatives),
    },
  });
});
