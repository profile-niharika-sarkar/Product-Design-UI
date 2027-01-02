import { useSearchParams } from 'react-router';
import { ActiveSessionAlert } from '@/components/challenges/ActiveSessionAlert';
import { Catalogue } from '@/components/challenges/Catalogue';
import { ForYou } from '@/components/challenges/ForYou';
import { PageHeader } from '@/components/layout/PageHeader';
import { Tabs } from '@/components/ui';
import { useLearner } from '@/hooks/useStore';

export function Challenges() {
  const state = useLearner();
  const [params, setParams] = useSearchParams();
  return (
    <>
      <PageHeader
        title="Challenges"
        art="arena"
        description="Realistic problems with a clear goal. Solve them any way you like; the result is what gets checked and scored."
      />
      <div className="grid grid-cols-1 gap-6">
        <ActiveSessionAlert state={state} />
        <Tabs
          label="Challenges"
          // Any filter in the address belongs to the full list.
          value={params.size > 0 ? 'all' : 'for-you'}
          onChange={(tab) => setParams(tab === 'all' ? { view: 'all' } : {}, { replace: true })}
          items={[
            { id: 'for-you', label: 'For you', content: <ForYou /> },
            { id: 'all', label: 'All challenges', content: <Catalogue /> },
          ]}
        />
      </div>
    </>
  );
}
