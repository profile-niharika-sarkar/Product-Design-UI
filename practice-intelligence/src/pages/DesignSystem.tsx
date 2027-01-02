import { Eraser, Inbox, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { SceneStrip } from '@/art/Scene';
import { scenes, type SceneName } from '@/art/scenes';
import { useEffect, useState, type ReactNode } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { CodeBlock, Terminal } from '@/components/terminal/Terminal';
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  Checkbox,
  Code,
  ConfirmDialog,
  DifficultyBadge,
  Disclosure,
  EmptyState,
  IconButton,
  Kbd,
  Menu,
  Modal,
  ProgressBar,
  RadioGroup,
  SelectField,
  Skeleton,
  StatusBadge,
  Switch,
  Tabs,
  TextArea,
  TextField,
  Tooltip,
  useToast,
  type ProgressState,
} from '@/components/ui';
import { contrast } from '@/utils/contrast';
import type { HistoryEntry } from '@/types';

const Section = ({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) => (
  <section className="grid grid-cols-1 gap-4">
    <div className="grid gap-1">
      <h2 className="text-heading">{title}</h2>
      {note && <p className="max-w-[65ch] text-muted">{note}</p>}
    </div>
    {children}
  </section>
);

const Row = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-3">{children}</div>;
const Stack = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-1 gap-12">{children}</div>;

export default function DesignSystem() {
  return (
    <>
      <PageHeader
        title="Design system"
        description="Every token and component the product is built from. Values are read live from the stylesheet, so this page can’t fall out of date."
      />
      <Tabs
        label="Design system sections"
        items={[
          { id: 'foundations', label: 'Foundations', content: <Foundations /> },
          { id: 'actions', label: 'Buttons and forms', content: <Actions /> },
          { id: 'containers', label: 'Cards and overlays', content: <Containers /> },
          { id: 'status', label: 'Status', content: <Statuses /> },
          { id: 'terminal', label: 'Terminal', content: <TerminalSpecimen /> },
        ]}
      />
    </>
  );
}

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const colours: { group: string; names: [string, string][] }[] = [
  {
    group: 'Surfaces and lines',
    names: [
      ['canvas', 'Page, terminal, inputs'],
      ['sidebar', 'Sidebar, terminal header'],
      ['card', 'Cards, dialogs'],
      ['raised', 'Menus, secondary buttons'],
      ['line', 'Dividers only'],
      ['control', 'Edge of a control'],
    ],
  },
  {
    group: 'Fills',
    names: [
      ['accent', 'Main action, selection'],
      ['info', 'In progress'],
      ['success', 'Passed'],
      ['warning', 'Needs attention'],
      ['danger', 'Failed, destructive'],
      ['ai', 'The assistant, nothing else'],
    ],
  },
  {
    group: 'Text',
    names: [
      ['ink', 'Main text'],
      ['muted', 'Secondary text'],
      ['accent-text', 'Accent words'],
      ['info-text', 'Info words'],
      ['success-text', 'Success words'],
      ['warning-text', 'Warning words'],
      ['danger-text', 'Error words'],
      ['ai-text', 'Assistant words'],
    ],
  },
];

const surfaces = ['canvas', 'sidebar', 'card', 'raised'];

const typeScale: [string, string, string][] = [
  ['text-hero', 'Hero', 'The one main action on the overview'],
  ['text-display', 'Display', 'Page titles on desktop'],
  ['text-title', 'Title', 'Page titles on mobile, key figures'],
  ['text-heading', 'Heading', 'Cards and sections'],
  ['text-reading', 'Reading', 'Lessons and introductions'],
  ['text-body', 'Body', 'Interface text, the default'],
  ['text-caption', 'Caption', 'Labels and supporting detail'],
  ['font-mono text-terminal', 'kubectl get pods', 'Commands, files, resources'],
];

function Foundations() {
  return (
    <Stack>
      <Section title="Colour" note="Plain names are for fills and icons. Names ending in -text are lighter, so words stay readable on dark surfaces.">
        <div className="layout-grid">
          {colours.map(({ group, names }) => (
            <Card key={group} title={group} headingLevel={3} className="col-span-full md:col-span-4">
              <ul className="grid gap-3">
                {names.map(([name, use]) => (
                  <li key={name} className="flex items-center gap-3">
                    <span aria-hidden style={{ background: `var(--color-${name})` }} className="size-10 shrink-0 rounded-md ring-1 ring-control ring-inset" />
                    <span className="grid">
                      <span className="font-medium">{name}</span>
                      <span className="text-caption text-muted">
                        {token(`--color-${name}`)} · {use}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Text contrast" note="Calculated from the tokens above. WCAG AA needs 4.5:1 for text.">
        <div tabIndex={0} role="group" aria-label="Contrast table" className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-xl text-left">
            <thead className="bg-sidebar text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Text
                </th>
                {surfaces.map((surface) => (
                  <th key={surface} scope="col" className="px-4 py-3 font-medium">
                    On {surface}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {colours[2]!.names.map(([name]) => (
                <tr key={name} className="border-t border-line">
                  <th scope="row" style={{ color: `var(--color-${name})` }} className="px-4 py-3 font-medium">
                    {name}
                  </th>
                  {surfaces.map((surface) => {
                    const ratio = contrast(token(`--color-${name}`), token(`--color-${surface}`));
                    return (
                      <td key={surface} className="px-4 py-3 tabular-nums">
                        {ratio.toFixed(1)} <span className="text-muted">{ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fails'}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="Typography"
        note="Inter is the product speaking. JetBrains Mono marks anything that exists in the environment, and is used for nothing else."
      >
        <Card>
          <ul className="grid gap-5">
            {typeScale.map(([className, sample, use]) => (
              <li key={className} className="grid items-baseline gap-1 md:grid-cols-[1fr_280px]">
                <span className={className}>{sample}</span>
                <span className="text-caption text-muted">
                  {className} · {use}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </Section>

      <Section title="Spacing" note="Steps of 8px between elements. 4px and 12px appear only inside controls.">
        <Card>
          <ul className="grid gap-3">
            {[1, 2, 3, 4, 6, 8, 12].map((step) => (
              <li key={step} className="flex items-center gap-4">
                <span className="w-24 text-caption text-muted tabular-nums">
                  {step} · {step * 4}px
                </span>
                <span aria-hidden style={{ width: step * 16 }} className="h-4 rounded-sm bg-accent" />
              </li>
            ))}
          </ul>
          <p className="text-caption text-muted">Bars are drawn at four times their real size.</p>
        </Card>
      </Section>

      <Section title="Grid" note="4 columns on mobile, 8 from 768px, 12 from 1024px. Content stops growing at 1280px.">
        <div aria-hidden className="layout-grid">
          {Array.from({ length: 12 }, (_, index) => (
            <span
              key={index}
              className={`grid h-16 place-items-center rounded-md bg-accent/12 text-caption text-accent-text ${index >= 8 ? 'hidden lg:grid' : index >= 4 ? 'hidden md:grid' : ''}`}
            >
              {index + 1}
            </span>
          ))}
        </div>
      </Section>

      <Section title="Shape and depth" note="Depth comes from surface colour. Only things that float above the page have a shadow.">
        <div className="grid gap-4 md:grid-cols-4">
          {[
            ['rounded-sm', '4px · badges, code'],
            ['rounded-md', '8px · controls'],
            ['rounded-lg', '12px · cards'],
            ['rounded-md shadow-overlay', 'Overlay shadow · menus'],
          ].map(([className, label]) => (
            <div key={label} className={`border border-line bg-raised p-4 ${className}`}>
              {label}
            </div>
          ))}
        </div>
      </Section>
    </Stack>
  );
}

function Actions() {
  const notify = useToast();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('web frontend');
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(true);
  const [size, setSize] = useState<'pods' | 'services' | 'deployments'>('pods');
  const validName = /^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/.test(name);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(timer);
  }, [loading]);

  const pressed = (title: string) => () => notify({ title: `${title} pressed` });

  return (
    <Stack>
      <Section title="Pictures" note="One small world, drawn in code. Cyan is the learner, violet the assistant, mint is proven and amber is a fault.">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {(Object.keys(scenes) as SceneName[]).map((name) => (
            <li key={name} className="grid gap-2">
              <SceneStrip name={name} className="h-32 rounded-md border border-line" />
              <span className="text-caption text-muted">{name.replaceAll('-', ' ')}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Buttons" note="One primary button per view. Ghost is for actions that support the main one.">
        <Card>
          <Row>
            <Button variant="primary" icon={Play} onClick={pressed('Primary')}>
              Primary
            </Button>
            <Button onClick={pressed('Secondary')}>Secondary</Button>
            <Button variant="ghost" onClick={pressed('Ghost')}>
              Ghost
            </Button>
            <Button variant="danger" icon={Trash2} onClick={pressed('Danger')}>
              Danger
            </Button>
            <ButtonLink to="/challenges">Link to Challenges</ButtonLink>
          </Row>
          <Row>
            <Button size="sm" onClick={pressed('Small')}>
              Small, 32px
            </Button>
            <Button onClick={pressed('Medium')}>Medium, 40px</Button>
            <Button size="lg" onClick={pressed('Large')}>
              Large, 48px
            </Button>
          </Row>
          <Row>
            <Button disabled>Disabled</Button>
            <Button variant="primary" loading={loading} onClick={() => setLoading(true)}>
              {loading ? 'Validating' : 'Show loading'}
            </Button>
            <IconButton icon={Plus} label="Add" variant="secondary" onClick={pressed('Add')} />
            <IconButton icon={RotateCcw} label="Reset" onClick={pressed('Reset')} />
          </Row>
        </Card>
      </Section>

      <Section title="Form elements" note="Every field has a visible label. Errors say how to fix the problem.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Fields" headingLevel={3}>
            <TextField
              label="Deployment name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              hint="Try replacing the space with a hyphen."
              error={validName ? undefined : 'Use lowercase letters, numbers and hyphens, like web-frontend.'}
            />
            <SelectField
              label="Namespace"
              options={[
                { value: 'default', label: 'default' },
                { value: 'storefront', label: 'storefront' },
              ]}
            />
            <TextArea label="Notes" rows={3} placeholder="What did you check first?" />
            <TextField label="Disabled field" value="Not editable" disabled readOnly />
          </Card>
          <Card title="Choices" headingLevel={3}>
            <Checkbox label="Show completed challenges" hint="Use with a separate apply step." checked={checked} onChange={setChecked} />
            <Switch label="Offer hints when I seem stuck" hint="Applies straight away." checked={on} onChange={setOn} />
            <RadioGroup
              label="Resource"
              value={size}
              onChange={setSize}
              options={[
                { value: 'pods', label: 'Pods' },
                { value: 'services', label: 'Services' },
                { value: 'deployments', label: 'Deployments' },
              ]}
            />
          </Card>
        </div>
      </Section>
    </Stack>
  );
}

function Containers() {
  const notify = useToast();
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <Stack>
      <Section title="Cards" note="A card groups one subject. Cards are never placed inside other cards.">
        <div className="grid gap-6 lg:grid-cols-3">
          <Card
            title="With a footer"
            description="Actions sit at the bottom so they line up across a row."
            headingLevel={3}
            footer={
              <Button size="sm" onClick={() => notify({ title: 'Footer action pressed' })}>
                Footer action
              </Button>
            }
          />
          <Card title="With a status" description="One badge or small action, top right." headingLevel={3} action={<StatusBadge state="in-progress" />} />
          <Card title="Opens Challenges" description="The whole card is clickable, through a single link." headingLevel={3} to="/challenges" />
        </div>
      </Section>

      <Section title="Navigation" note="The sidebar, top bar and page finder around this page are the components themselves.">
        <Card>
          <ul className="grid gap-2 text-muted">
            <li>
              <span className="text-ink">Page finder</span>: <Kbd>Ctrl</Kbd> <Kbd>K</Kbd> or <Kbd>⌘</Kbd> <Kbd>K</Kbd> from anywhere.
            </li>
            <li>
              <span className="text-ink">1280px and up</span>: full sidebar, which can be collapsed. The choice is remembered.
            </li>
            <li>
              <span className="text-ink">768 to 1279px</span>: icons with tooltips.
            </li>
            <li>
              <span className="text-ink">Below 768px</span>: bottom bar, with the rest under More.
            </li>
          </ul>
        </Card>
      </Section>

      <Section title="Tabs" note="Arrow keys move between tabs; Home and End jump to the ends.">
        <Card>
          <Tabs
            label="Example tabs"
            items={[
              { id: 'for-you', label: 'For you', count: 3, content: <p className="text-muted">Recommended challenges.</p> },
              { id: 'all', label: 'All challenges', count: 12, content: <p className="text-muted">The full catalogue.</p> },
              { id: 'done', label: 'Completed', content: <p className="text-muted">Past results.</p> },
            ]}
          />
        </Card>
      </Section>

      <Section title="Overlays">
        <Card>
          <Row>
            <Button onClick={() => setModal(true)}>Open modal</Button>
            <Button onClick={() => setConfirm(true)}>Open confirmation</Button>
            <Button onClick={() => notify({ tone: 'success', title: 'Checks passed', description: 'All 3 pods are running.' })}>
              Success toast
            </Button>
            <Button onClick={() => notify({ tone: 'danger', title: "Reply didn't arrive", description: 'Your question is kept. Try again.' })}>
              Error toast
            </Button>
            <Menu
              label="Example menu"
              align="start"
              className="tap-target h-10 rounded-md border border-control bg-raised px-4 font-semibold hover:bg-line"
              trigger="Open menu"
              items={[
                { label: 'Clear terminal', icon: Eraser, onSelect: () => notify({ title: 'Clear terminal chosen' }) },
                { label: 'Give up', icon: Trash2, destructive: true, separated: true, onSelect: () => notify({ title: 'Give up chosen' }) },
              ]}
            />
            <Tooltip label="Tooltips name icon buttons">
              <span className="text-muted underline decoration-dotted underline-offset-4">Hover for a tooltip</span>
            </Tooltip>
          </Row>
        </Card>
        <Modal open={modal} onClose={() => setModal(false)} title="Modal">
          <p className="text-muted">
            Focus stays inside until it closes, then returns to the button that opened it. Press <Kbd>Esc</Kbd> or click outside to
            close.
          </p>
        </Modal>
        <ConfirmDialog
          open={confirm}
          onClose={() => setConfirm(false)}
          onConfirm={() => notify({ tone: 'success', title: 'Environment reset (example)' })}
          title="Reset environment?"
          confirmLabel="Reset environment"
          cancelLabel="Keep working"
          destructive
        >
          Files and the cluster return to how they started. Your time and hints used are kept.
        </ConfirmDialog>
      </Section>

      <Section title="Expandable sections">
        <Card>
          <div>
            <Disclosure title="Learning objectives" defaultOpen>
              Diagnose an image pull failure from pod events.
            </Disclosure>
            <Disclosure title="Expected output" meta={<Badge>3 pods</Badge>}>
              All pods report <Code>1/1 Running</Code>.
            </Disclosure>
          </div>
        </Card>
      </Section>
    </Stack>
  );
}

const progressStates: ProgressState[] = ['not-started', 'in-progress', 'completed', 'unfinished', 'failed', 'locked', 'preview'];

function Statuses() {
  return (
    <Stack>
      <Section title="Progress states" note="Colour never carries meaning alone. Each state has its own icon and word.">
        <Card>
          <Row>
            {progressStates.map((state) => (
              <StatusBadge key={state} state={state} />
            ))}
          </Row>
          <Row>
            <DifficultyBadge level="beginner" />
            <DifficultyBadge level="intermediate" />
            <DifficultyBadge level="advanced" />
          </Row>
        </Card>
      </Section>
      <Section title="Progress bars">
        <Card className="max-w-xl">
          <ProgressBar label="Example: path progress" value={4} max={9} valueText="4 of 9 lessons" />
          <ProgressBar label="Example: checks passed" value={100} tone="success" />
          <ProgressBar label="Example: nothing yet" value={0} />
        </Card>
      </Section>
      <Section title="Alerts" note="For messages that should stay until the situation changes.">
        <div className="grid gap-3 lg:grid-cols-2">
          <Alert tone="info" title="You have a challenge in progress">
            Resume it, or give up to start another.
          </Alert>
          <Alert tone="success" title="All checks passed">
            The Service routes to 3 healthy pods.
          </Alert>
          <Alert tone="warning" title="The running image doesn’t match your file">
            The next <Code>kubectl apply</Code> would undo the fix.
          </Alert>
          <Alert tone="danger" title="ImagePullBackOff">
            The node can’t download the container image.
          </Alert>
        </div>
      </Section>
      <Section title="Loading and empty">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4" />
            <Skeleton className="h-4 w-3/4" />
          </Card>
          <EmptyState icon={Inbox} title="No finished challenges yet" action={<ButtonLink to="/challenges">Browse challenges</ButtonLink>}>
            Results appear here after your first one.
          </EmptyState>
        </div>
      </Section>
    </Stack>
  );
}

const sample: HistoryEntry[] = [
  {
    command: 'kubectl apply -f deployment.yaml',
    exitCode: 0,
    output: [{ text: 'deployment.apps/web-frontend created', tone: 'success' }],
  },
  {
    command: 'kubectl get pods',
    exitCode: 0,
    output: [
      { text: 'NAME                            READY   STATUS             RESTARTS   AGE', tone: 'muted' },
      { text: 'web-frontend-6c9f7d8b54-4xk2p   0/1     ImagePullBackOff   0          42s', tone: 'error' },
      { text: 'web-frontend-6c9f7d8b54-9qwlz   0/1     ImagePullBackOff   0          42s', tone: 'error' },
      { text: 'web-frontend-6c9f7d8b54-tn7vd   0/1     ErrImagePull       0          42s', tone: 'error' },
    ],
  },
];

function TerminalSpecimen() {
  const [entries, setEntries] = useState(sample);
  return (
    <Stack>
      <Section
        title="Terminal"
        note="Display and input only. No cluster is attached on this page; try it for real in Practice Labs. Up and Down recall commands, Ctrl+C clears the line, and Tab leaves the terminal."
      >
        <div className="h-96">
          <Terminal
            entries={entries}
            intro="Sample output from a failed rollout."
            onCommand={(command) =>
              setEntries((current) => [
                ...current,
                { command, exitCode: 1, output: [{ text: 'No environment is attached to this sample.', tone: 'warning' }] },
              ])
            }
            actions={
              <>
                <IconButton icon={Eraser} label="Clear terminal" size="sm" onClick={() => setEntries([])} />
                <IconButton icon={RotateCcw} label="Restore sample" size="sm" onClick={() => setEntries(sample)} />
              </>
            }
          />
        </div>
      </Section>
      <Section title="Code block" note="For files and examples in lessons. Scrolls sideways instead of wrapping.">
        <CodeBlock
          label="service.yaml"
          code={`apiVersion: v1
kind: Service
metadata:
  name: web-frontend
spec:
  selector:
    app: web-frontend
  ports:
    - port: 80
      targetPort: 80`}
        />
      </Section>
    </Stack>
  );
}
