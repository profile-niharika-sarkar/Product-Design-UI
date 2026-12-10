import { useCallback } from 'react';
import { useCategories, useInventoryAnalysis } from '@/data/queries.ts';
import { useRepository } from '@/data/RepositoryContext.tsx';
import { answerQuestion } from './analyst.ts';
import { AnswerSchema, type AssistantAnswer } from './schema.ts';

/**
 * Ask a question. With Supabase, the edge function answers (server-side retrieval
 * under RLS, optional LLM wording). In the demo workspace, the same analyst runs
 * in the browser over the same records the pages show. Either way the result is
 * schema-validated before it reaches the UI.
 */
export function useAssistant() {
  const repo = useRepository();
  const inv = useInventoryAnalysis();
  const categories = useCategories();
  const ready = !!(inv.analysis && categories.data);

  const ask = useCallback(
    async (question: string): Promise<AssistantAnswer> => {
      const remote = repo.askAssistant(question);
      if (remote) return AnswerSchema.parse(await remote);
      if (!inv.analysis || !inv.products || !inv.suppliers || !inv.orders || !inv.purchaseOrders || !categories.data) {
        throw new Error('Your data is still loading. Try again in a moment.');
      }
      return AnswerSchema.parse(
        answerQuestion(question, {
          products: inv.products,
          suppliers: inv.suppliers,
          categories: categories.data,
          orders: inv.orders,
          purchaseOrders: inv.purchaseOrders,
          analysis: inv.analysis,
          now: new Date(),
        }),
      );
    },
    [repo, inv.analysis, inv.products, inv.suppliers, inv.orders, inv.purchaseOrders, categories.data],
  );

  return { ask, ready, mode: repo.mode };
}
