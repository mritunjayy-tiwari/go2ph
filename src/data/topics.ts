export type { Topic, QuizQuestion, InterviewQA, Exercise } from "./types";
export { concurrencyTopics } from "./concurrency";
export { typeSystemTopics } from "./typesystem";
export { advancedTopics } from "./advanced";

import { concurrencyTopics } from "./concurrency";
import { typeSystemTopics } from "./typesystem";
import { advancedTopics } from "./advanced";

export const topics = [
  ...concurrencyTopics,
  ...typeSystemTopics,
  ...advancedTopics,
];
