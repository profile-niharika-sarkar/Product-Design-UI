import { hintPoints, scoring } from '@/services/scoring';

const parts = [
  ['Correct result', scoring.correctness, 'Shared equally between the success criteria.'],
  [
    'Independence',
    scoring.independence,
    `For each fault, the first hint costs ${hintPoints[1]} points, the second ${hintPoints[2]} and the solution ${hintPoints[3]}.`,
  ],
  ['Diagnosis', scoring.diagnosis, 'For looking at the evidence before changing anything.'],
  ['Pace', scoring.pace, 'Full marks within the suggested time, then fewer the longer it takes.'],
] as const;

export const ScoringTable = () => (
  <div className="grid gap-4">
    <table className="w-full text-left">
      <thead className="sr-only">
        <tr>
          <th scope="col">Part</th>
          <th scope="col">Points</th>
        </tr>
      </thead>
      <tbody>
        {parts.map(([name, points, rule]) => (
          <tr key={name} className="border-b border-line">
            <th scope="row" className="py-3 pr-4 font-medium">
              {name}
              <span className="mt-1 block font-normal text-muted">{rule}</span>
            </th>
            <td className="py-3 text-right align-top text-heading tabular-nums">{points}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p>
      <span className="font-medium">Always free:</span>{' '}
      <span className="text-muted">errors, failed checks, starting over, and asking what something means. Making mistakes is the point.</span>
    </p>
  </div>
);
