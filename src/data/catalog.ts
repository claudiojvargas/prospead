import { ProspectLoader } from '../services/prospect-loader'

export const catalog = ProspectLoader.load(
  import.meta.glob('/src/data/prospects/**/*.json', {
    eager: true,
    import: 'default',
  }),
)
