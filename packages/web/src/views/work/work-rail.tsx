import { observer } from 'mobx-react-lite';
import { Fragment } from 'react';
import { Icon } from '../../components/icon/icon';
import { AppLink } from '../../components/link/app-link';
import { StepNode } from '../../components/node/step-node';
import type { RailItem } from '../../stores/work/rail-item';
import { useWork } from './work-context';

interface WorkRailProps {
  /** True while the rail is folded to a strip of state marks. */
  isFolded: boolean;
  onFold: () => void;
}

/** The rail: the board, folded to one item per piece of work, to hop between agents. */
export const WorkRail = observer(function WorkRail({ isFolded, onFold }: WorkRailProps) {
  const { rail } = useWork();
  return (
    <nav className="tf-rail" aria-label="All work">
      <div className="tf-rail__head">
        <AppLink className="tf-caps" href="/">
          <Icon name="arrow-left" size="sm" />
          <span>Board</span>
        </AppLink>
        <button
          className="tf-btn tf-btn--sm tf-btn--icon tf-btn--quiet"
          type="button"
          aria-label={isFolded ? 'Unfold the list' : 'Fold the list to a strip'}
          aria-pressed={isFolded}
          onClick={onFold}
        >
          <Icon name="sidebar" />
        </button>
      </div>
      {rail.groups.map((group) => (
        <Fragment key={group.name}>
          <div className={group.isYours ? 'tf-rail__group is-you' : 'tf-rail__group'}>
            <span>{group.name}</span>{' '}
            <b className={group.isYours ? 'tf-count tf-count--you' : 'tf-count'}>{group.count}</b>
          </div>
          {group.items.map((item) => (
            <RailItemView key={item.id} item={item} />
          ))}
        </Fragment>
      ))}
      {rail.doneToday > 0 && (
        <div className="tf-rail__foot">
          <AppLink href="/">Done today · {rail.doneToday}</AppLink>
        </div>
      )}
    </nav>
  );
});

const RailItemView = observer(function RailItemView({ item }: { item: RailItem }) {
  const classes = ['tf-rail__item', item.toneClass, item.isOpen ? 'is-open' : ''];
  return (
    <AppLink
      className={classes.filter(Boolean).join(' ')}
      href={item.href}
      aria-current={item.isOpen ? 'page' : undefined}
      title={`${item.title} · ${item.sub}`}
    >
      <StepNode doer={item.doer} stateClass={item.nodeClass} />
      <span className="tf-rail__title">{item.title}</span>{' '}
      <span className="tf-rail__sub">{item.sub}</span>{' '}
      <span className="tf-clock">{item.clock}</span>
      <span className="tf-mini" aria-hidden="true">
        {item.bars.map((bar, stage) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a bar is nothing but its stage's place.
          <i key={stage} className={bar || undefined} />
        ))}
      </span>
    </AppLink>
  );
});
