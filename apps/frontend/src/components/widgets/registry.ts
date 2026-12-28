import type { ComponentType } from 'react';
import type { WidgetComponentProps, WidgetType } from '@/types/widget';
import {
  TonnageCompactWidget,
  TonnageWideWidget,
} from './tonnage/TonnageWidgets';
import { E1rmCompactWidget, E1rmWideWidget } from './e1rm/E1rmWidgets';
import {
  AdherenceWideWidget,
  AdherenceFullWidget,
} from './adherence/AdherenceWidgets';
import {
  BodyweightCompactWidget,
  BodyweightWideWidget,
} from './bodyweight/BodyweightWidgets';
import { MuscleVolumeFullWidget } from './muscle-volume/MuscleVolumeFullWidget';
import { TodaySessionWidget } from './today/TodaySessionWidget';
import { QuickActionsWidget } from './quick-actions/QuickActionsWidget';
import { NotificationsWidget } from './notifications/NotificationsWidget';
import { MetricTrackerWidget } from './metric-tracker/MetricTrackerWidget';

export const widgetRegistry: Record<
  WidgetType,
  ComponentType<WidgetComponentProps>
> = {
  todaySession: TodaySessionWidget,
  quickActions: QuickActionsWidget,
  notifications: NotificationsWidget,
  tonnageCompact: TonnageCompactWidget,
  tonnageWide: TonnageWideWidget,
  e1rmCompact: E1rmCompactWidget,
  e1rmWide: E1rmWideWidget,
  adherenceWide: AdherenceWideWidget,
  adherenceFull: AdherenceFullWidget,
  bodyweightCompact: BodyweightCompactWidget,
  bodyweightWide: BodyweightWideWidget,
  muscleVolumeFull: MuscleVolumeFullWidget,
  metricTrackerCompact: MetricTrackerWidget,
  metricTrackerWide: MetricTrackerWidget,
  metricTrackerFull: MetricTrackerWidget,
};
