import { cx } from '@/utils/cx';
import { scenes, viewOf, type SceneName } from './scenes';

/** One of the product's pictures. Always decoration: whatever it shows is also in the words beside it. */
export const Scene = ({ name, className }: { name: SceneName; className?: string }) => (
  <svg aria-hidden viewBox={viewOf(name)} className={cx('scene', className)} dangerouslySetInnerHTML={{ __html: scenes[name] }} />
);

/** A picture across the top of a card. */
export const SceneStrip = ({ name, className }: { name: SceneName; className?: string }) => (
  <div aria-hidden className={cx('sky still', className)}>
    <Scene name={name} className="absolute inset-x-0 -inset-y-[7%] h-[114%] w-full" />
  </div>
);

/** A small window onto a picture, for rows in a list. It moves when its row is pointed at. */
export const SceneThumb = ({ name, className }: { name: SceneName; className?: string }) => (
  <span aria-hidden className={cx('sky still thumb block h-14 w-16 shrink-0 rounded-md border border-line', className)}>
    <Scene name={name} className="absolute -inset-[8%] size-[116%]" />
  </span>
);

export const isScene = (name: string): name is SceneName => Object.hasOwn(scenes, name);
