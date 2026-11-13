import { handleDiary } from '../../../server/diary.mjs';

export function onRequest(context) {
  return handleDiary(context.request, context.env, context);
}
