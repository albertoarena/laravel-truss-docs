import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({
      extend: z.object({
        /**
         * Marks the page whose content is the FAQ, so the Head override knows to
         * emit FAQPage structured data for it. A flag rather than the questions
         * themselves: the content lives in src/data/faq.ts, which both the page
         * and the markup read, so the two cannot drift.
         */
        faq: z.boolean().optional(),
      }),
    }),
  }),
};
