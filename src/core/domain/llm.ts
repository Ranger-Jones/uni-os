// Which language model answers, kept free of Node imports so the renderer can use it.

export type LlmProvider = 'anthropic' | 'openai' | 'local'

export interface LlmModels {
  anthropicModel: string
  openaiModel: string
  localModel: string
}

export const modelFor = (s: LlmModels, provider: LlmProvider): string =>
  provider === 'anthropic' ? s.anthropicModel : provider === 'openai' ? s.openaiModel : s.localModel
