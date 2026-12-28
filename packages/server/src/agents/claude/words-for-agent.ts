import type { Answer, Question } from '@t-flow/contract';
import type { MessageForAgent } from '../agent-runtime.js';

/** What T-Flow says to a Claude agent that is not its instructions: the words around the human's own. */
export class WordsForAgent {
  /** A message of the human's, with where its files are. */
  ofMessage(message: MessageForAgent): string {
    const files = message.files.map((file) => `- ${file.name}: ${file.path}`);
    const attached = files.length > 0 ? ['', 'Files attached to this message:', ...files] : [];
    return [`The human says: ${message.text}`, ...attached].join('\n');
  }

  /**
   * An answer that comes when the call that asked no longer waits for it: after a restart, or
   * once the wait was cut short. The agent is told what it asked, and what the answer is.
   */
  ofLateAnswer(question: Question, answer: Answer, allowed: boolean): string {
    const words = 'option' in answer ? answer.option : answer.text;
    if (question.kind !== 'permission') {
      return `You asked the human: "${question.question}"\nYou were stopped before the answer came. It is: ${words}\nGo on with your step.`;
    }
    const asked = `You asked to be allowed this, and were stopped before the answer came:\n${question.question}`;
    return allowed
      ? `${asked}\nThe human allows it once. If it is still needed, make the very same call again, with nothing in it changed: any other is asked about anew. Then go on with your step.`
      : `${asked}\nThe human does not allow it. They said: ${words}\nGo on with your step without it.`;
  }
}
