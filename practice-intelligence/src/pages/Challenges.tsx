import { SearchX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { ActiveSessionAlert } from '@/components/challenges/ActiveSessionAlert';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Checkbox, EmptyState, SelectField, TextField } from '@/components/ui';
import { skillName, skills } from '@/data/skills';
import { useLearner } from '@/hooks/useStore';
import { filterChallenges, noFilters, type CatalogueFilters } from '@/services/catalogue';
import type { SkillId } from '@/types';
import { plural } from '@/utils/dates';

const levels = [
  { value: '', label: 'Any difficulty' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const statuses = [
  { value: '', label: 'Any status' },
  { value: 'not-started', label: 'Not started' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'unfinished', label: 'Unfinished' },
  { value: 'completed', label: 'Completed' },
];

const allowed = (value: string | null, options: { value: string }[]) => (options.some((option) => option.value === value) ? value! : '');
const skillOptions = [{ value: '', label: 'Any skill' }, ...skills.map(({ id, name }) => ({ value: id as string, label: name }))];

const fromAddress = (params: URLSearchParams): CatalogueFilters => ({
  q: params.get('q') ?? '',
  skill: allowed(params.get('skill'), skillOptions),
  level: allowed(params.get('level'), levels),
  status: allowed(params.get('status'), statuses),
  playable: params.get('playable') === '1',
});

/**
 * Filters are copied to the address, so they survive going back from a briefing and can be shared.
 * The page's own state stays in charge, because the address updates too late to drive a text field.
 */
function useFilters() {
  const [params, setParams] = useSearchParams();
  const { state: origin } = useLocation();
  const [filters, setFilters] = useState(() => fromAddress(params));

  // Follow the address only when something else changed it, such as the Challenges link in the sidebar.
  useEffect(() => {
    if (origin !== 'filters') setFilters(fromAddress(params));
  }, [params, origin]);

  const update = (changes: Partial<CatalogueFilters>) => {
    const next = { ...filters, ...changes };
    setFilters(next);
    setParams(
      Object.fromEntries(Object.entries(next).flatMap(([key, value]) => (value ? [[key, value === true ? '1' : value]] : []))),
      { replace: true, state: 'filters' },
    );
  };
  return [filters, update] as const;
}

function describe({ q, skill, level, status, playable }: CatalogueFilters) {
  const named = (options: { value: string; label: string }[], value: string) => options.find((option) => option.value === value)?.label.toLowerCase();
  return [
    q.trim() && `“${q.trim()}”`,
    skill && skillName(skill as SkillId),
    level && named(levels, level),
    status && named(statuses, status),
    playable && 'playable now',
  ]
    .filter(Boolean)
    .join(', ');
}

export function Challenges() {
  const state = useLearner();
  const [filters, update] = useFilters();
  const results = filterChallenges(state, filters);
  const active = describe(filters);
  const clear = () => update(noFilters);

  return (
    <>
      <PageHeader
        title="Challenges"
        description="Realistic problems with a clear goal. Solve them any way you like; the result is what gets checked and scored."
      />
      <div className="grid grid-cols-1 gap-6">
        <ActiveSessionAlert state={state} />
        <search className="grid grid-cols-1 items-end gap-4 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <TextField type="search" label="Search" placeholder="Try “disk” or “service”" value={filters.q} onChange={(event) => update({ q: event.target.value })} />
          <SelectField label="Skill" options={skillOptions} value={filters.skill} onChange={(event) => update({ skill: event.target.value })} />
          <SelectField label="Difficulty" options={levels} value={filters.level} onChange={(event) => update({ level: event.target.value })} />
          <SelectField label="Status" options={statuses} value={filters.status} onChange={(event) => update({ status: event.target.value })} />
        </search>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p role="status" className="font-medium">
            {plural(results.length, 'challenge')}
          </p>
          <Checkbox label="Playable now" checked={filters.playable} onChange={(playable) => update({ playable })} />
          {active && (
            <Button variant="ghost" size="sm" onClick={clear}>
              Clear filters
            </Button>
          )}
        </div>
        {results.length > 0 ? (
          <ul className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
            {results.map((challenge) => (
              <li key={challenge.id}>
                <ChallengeCard challenge={challenge} state={state} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={SearchX} title="No challenges match" action={<Button onClick={clear}>Show all challenges</Button>}>
            Nothing fits {active}. Try removing a filter.
          </EmptyState>
        )}
      </div>
    </>
  );
}
