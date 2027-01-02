import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { FileList } from '@/components/playground/FileList';
import { Workspace } from '@/components/playground/Workspace';
import { Badge, Code, Disclosure, RichText } from '@/components/ui';
import { experiments } from '@/data/experiments';
import { sandbox } from '@/data/scenarios/sandbox';
import { usePlayground } from '@/hooks/usePlayground';
import { useStore } from '@/hooks/useStore';
import { openSession } from '@/services/playground';
import { createSession } from '@/services/sessions';
import { NotFound } from './NotFound';

export default function Lab() {
  return useParams().labId === sandbox.id ? <Sandbox /> : <NotFound />;
}

/** The playground without a goal. Its environment is not saved; the time spent is. */
function Sandbox() {
  const { dispatch } = useStore();
  const [session, setSession] = useState(() => openSession(createSession(sandbox.id, new Date().toISOString()), sandbox));
  const play = usePlayground(sandbox, session, setSession);
  const { startedAt, elapsedSeconds } = session;
  const used = session.history.length > 0;
  const minutes = Math.max(1, Math.round(elapsedSeconds / 60));

  // Looking in without running anything isn't practice, so it isn't recorded.
  const logged = useRef(0);
  useEffect(() => {
    if (!used || logged.current === minutes) return;
    logged.current = minutes;
    dispatch({ type: 'log-lab', labId: sandbox.id, at: startedAt, minutes });
  }, [used, minutes, startedAt, dispatch]);

  return (
    <Workspace
      title="Kubernetes sandbox"
      back={{ to: '/labs', label: 'Back to Practice Labs' }}
      play={play}
      scenario={sandbox}
      conceptIds={['pods', 'deployments', 'images', 'labels', 'services']}
      intro={
        <>
          A web application is running here. Try anything you like.
          <br />
          Type kubectl get all to see it, or help to see what works here.
        </>
      }
      status={<Badge>Not scored</Badge>}
      brief={{
        label: 'Ideas',
        content: (
          <div className="grid gap-6">
            <section>
              <h3 className="mb-1 font-semibold">Things to try</h3>
              {experiments.map(({ title, body, commands }, index) => (
                <Disclosure key={title} title={title} defaultOpen={index === 0}>
                  <div className="grid gap-3">
                    <p>
                      <RichText>{body}</RichText>
                    </p>
                    <ol className="grid justify-items-start gap-2">
                      {commands.map((command, step) => (
                        <li key={`${step}${command}`}>
                          <Code>{command}</Code>
                        </li>
                      ))}
                    </ol>
                  </div>
                </Disclosure>
              ))}
            </section>
            <FileList files={play.files} onOpen={play.edit} />
          </div>
        ),
      }}
    />
  );
}
