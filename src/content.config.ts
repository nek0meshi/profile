import { defineCollection } from 'astro:content'
import { file } from 'astro/loaders'
import { z } from 'astro/zod'
import { parse } from 'yaml'

// getCollection は id の順に返すので、YAML に書いた順を order として持たせる（並べるのは src/content.ts）
const ordered = (path: string) =>
  file(path, {
    parser: (text) =>
      (parse(text) as Record<string, unknown>[]).map((item, order) => ({
        ...item,
        order,
      })),
  })

// 経歴（HISTORY）。上から新しい順に並べる
const history = defineCollection({
  loader: ordered('src/content/history.yaml'),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    period: z.string(),
    description: z.string(),
    techStacks: z.array(z.string()),
  }),
})

// スキル（SKILLS）のカード
const skills = defineCollection({
  loader: ordered('src/content/skills.yaml'),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    description: z.string(),
  }),
})

// スキル（SKILLS）の「その他」に並べる技術
const skillOthers = defineCollection({
  loader: ordered('src/content/skill-others.yaml'),
  schema: z.object({
    order: z.number(),
    name: z.string(),
  }),
})

// 作品とブログ（LINKS）
const works = defineCollection({
  loader: ordered('src/content/works.yaml'),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      title: z.string(),
      url: z.url(),
      description: z.string(),
      techStacks: z.array(z.string()),
      image: image(),
    }),
})

// 写真（PHOTOS）。scripts/resize-photos.ts で縮めてから src/assets/photos/ に置く
const photos = defineCollection({
  loader: ordered('src/content/photos.yaml'),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      image: image(),
      // 画面読み上げで写真の中身が分かるよう、空にしない
      alt: z.string().min(1),
    }),
})

export const collections = { history, skills, skillOthers, works, photos }
