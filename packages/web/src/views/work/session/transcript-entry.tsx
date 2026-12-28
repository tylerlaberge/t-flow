import type { Entry, EntryOf } from '@t-flow/contract';
import { AgentSaid } from './entries/agent-said';
import { HandedOffCard } from './entries/handed-off-card';
import { HumanMessage } from './entries/human-message';
import { MarkerView } from './entries/marker-view';
import { QuestionEntry } from './entries/question-entry';
import { Thought } from './entries/thought';
import { TodosLine } from './entries/todos-line';
import { Told } from './entries/told';

interface TranscriptEntryProps {
  /** Any line of the transcript but a tool call, which is drawn as part of its run. */
  entry: Exclude<Entry, EntryOf<'tool'>>;
}

/** Draws one line of the transcript. This is the one place that picks a component for a kind. */
export function TranscriptEntry({ entry }: TranscriptEntryProps) {
  switch (entry.kind) {
    case 'instruction':
      return <Told entry={entry} />;
    case 'message':
      return <HumanMessage entry={entry} />;
    case 'text':
      return <AgentSaid entry={entry} />;
    case 'thinking':
      return <Thought entry={entry} />;
    case 'todos':
      return <TodosLine entry={entry} />;
    case 'handoff':
      return <HandedOffCard entry={entry} />;
    case 'question':
      return <QuestionEntry entry={entry} />;
    case 'marker':
      return <MarkerView entry={entry} />;
    default:
      return entry satisfies never;
  }
}
