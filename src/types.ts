export const entryTypes = {
 thoughts: {label:'Мысли',questions:['О чём ты думаешь сейчас?','Что ты чувствуешь и с чем это связано?','Что сейчас для тебя особенно важно?']},
 memories: {label:'Воспоминания',questions:['Какой момент тебе хочется сохранить?','Какие детали делают его особенным: место, люди, звуки или запахи?','Что ты чувствуешь, когда вспоминаешь об этом?']},
 'future-letter': {label:'Письмо себе в будущее',questions:['Какой ты представляешь себя и свою жизнь в будущем?','О чём мечтаешь сейчас?','Что хочешь напомнить будущей себе?']}
};
export type EntryType=keyof typeof entryTypes;

export type Run = {text: string; bold?: boolean; color?: 'default' | 'rose' | 'sage'};
export type Presentation = {version: 1; background: 'default' | 'pink' | 'pistachio'; answers: [Run[], Run[], Run[]]; freeText: Run[]};
export const stickers = {button: {label: "Пуговица", src: "/images/pink-button.png"}, flower: {label: "Цветок", src: "/images/lily-head.png"}, envelope: {label: "Конверт", src: "/images/envelope.png"}};
export interface EntryDraft {
  sticker?: keyof typeof stickers;
  presentation?: Presentation;
  answers: [string, string, string];
  freeText: string;
}

interface EntryMetadata {
  id: string;
  type: EntryType;
  createdAt: string;
  updatedAt: string;
}

export type Entry = EntryMetadata & ({text: string} | EntryDraft);

export function hasEntryContent(draft: EntryDraft) {
  return [draft.freeText, ...draft.answers].some(value => value.trim() !== '');
}

export function entryExcerpt(entry: Entry) {
  if ('text' in entry) return entry.text;
  return [entry.freeText, ...entry.answers].find(value => value.trim() !== '') ?? '';
}

