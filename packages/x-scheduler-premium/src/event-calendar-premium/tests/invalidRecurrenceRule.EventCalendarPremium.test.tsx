import { EventCalendarPremium } from '@mui/x-scheduler-premium/event-calendar-premium';
import { recurringEventsFeature } from '@mui/x-scheduler-premium/recurring-events';
import {
  createSchedulerRenderer,
  DEFAULT_TESTING_VISIBLE_DATE,
  DEFAULT_TESTING_VISIBLE_DATE_STR,
  EventBuilder,
  getAllEventsByTitle,
} from 'test/utils/scheduler';
import type { SchedulerEvent } from '@mui/x-scheduler/models';
import { describe, it, expect } from 'vitest';

describe('EventCalendarPremium - invalid recurrence rule', () => {
  const { render } = createSchedulerRenderer({
    clockConfig: new Date(DEFAULT_TESTING_VISIBLE_DATE_STR),
  });

  it.each<[string, SchedulerEvent['rrule']]>([
    ['a COUNT of 0', 'FREQ=DAILY;COUNT=0'],
    ['a fractional COUNT', 'FREQ=DAILY;COUNT=1.5'],
    ['an INTERVAL with a sign', 'FREQ=DAILY;INTERVAL=+2'],
    ['a BYMONTH outside a yearly rule', 'FREQ=MONTHLY;BYMONTH=1,3'],
    ['an object with an interval of 0', { freq: 'DAILY', interval: 0 }],
    ['an object with a fractional interval', { freq: 'DAILY', interval: 1.5 }],
    ['an object with a count of 0', { freq: 'DAILY', count: 0 }],
    ['an object with a fractional count', { freq: 'DAILY', count: 1.5 }],
    ['an object with a byMonth outside a yearly rule', { freq: 'MONTHLY', byMonth: [1, 3] }],
  ])(
    'should render the event without its recurrence, and the other events, for %s',
    (_name, rrule) => {
      const regularEvent = EventBuilder.new()
        .title('Regular')
        .singleDay('2025-07-03T09:00:00Z')
        .build();
      const invalidEvent = {
        ...EventBuilder.new()
          .id('invalid')
          .title('Invalid')
          .singleDay('2025-07-01T11:00:00Z')
          .build(),
        rrule,
      };

      expect(() => {
        render(
          <EventCalendarPremium
            events={[invalidEvent, regularEvent]}
            visibleDate={DEFAULT_TESTING_VISIBLE_DATE}
            features={{ recurringEvents: recurringEventsFeature }}
          />,
        );
      }).toErrorDev(
        'MUI X Scheduler: The recurrence rule of the event "invalid" is not valid, so the event is rendered without its recurrence.',
      );

      expect(getAllEventsByTitle('Regular')).to.have.length(1);
      expect(getAllEventsByTitle('Invalid')).to.have.length(1);
    },
  );

  it('should log the error once per event', () => {
    const buildInvalidEvent = (id: string) => ({
      ...EventBuilder.new().id(id).title(id).singleDay('2025-07-01T11:00:00Z').build(),
      rrule: 'FREQ=DAILY;COUNT=0',
    });

    expect(() => {
      const { setProps } = render(
        <EventCalendarPremium
          events={[buildInvalidEvent('first'), buildInvalidEvent('second')]}
          visibleDate={DEFAULT_TESTING_VISIBLE_DATE}
          features={{ recurringEvents: recurringEventsFeature }}
        />,
      );
      // New event objects are processed again.
      setProps({ events: [buildInvalidEvent('first'), buildInvalidEvent('second')] });
    }).toErrorDev([
      'MUI X Scheduler: The recurrence rule of the event "first" is not valid',
      'MUI X Scheduler: The recurrence rule of the event "second" is not valid',
    ]);

    expect(getAllEventsByTitle('first')).to.have.length(1);
    expect(getAllEventsByTitle('second')).to.have.length(1);
  });
});
