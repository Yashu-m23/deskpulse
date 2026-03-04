import { useMemo } from 'react';
import {
  Book,
  FaceSatisfied,
  Flag,
  Information,
  Laptop,
  Ticket,
  Time,
  WarningAltFilled,
} from '@carbon/icons-react';
import { Column, Grid, SkeletonText } from '@carbon/react';
import { Dropdown, InlineNotification, Tag, Tile } from '@/design-system';
import { DataTable, DataTableSkeleton } from '@/design-system';

import type { DashboardSummary, DashboardTimeWindow } from '../types';
import './AdminDashboardView.scss';

interface TimeWindowOption {
  id: string;
  label: string;
  value: DashboardTimeWindow;
}

interface AdminDashboardViewProps {
  summary: DashboardSummary | null;
  isLoading: boolean;
  isFirstLoad: boolean;
  error?: string | null;
  timeWindow: DashboardTimeWindow;
  onTimeWindowChange: (value: DashboardTimeWindow) => void;
}

const TIME_WINDOW_OPTIONS: TimeWindowOption[] = [
  { id: '7d', label: 'Last 7 days', value: '7d' },
  { id: '30d', label: 'Last 30 days', value: '30d' },
];

const createRowsFromOrder = (record: Record<string, number>, order: string[]) =>
  order
    .filter(key => key in record)
    .map(key => ({
      id: key,
      label: key,
      value: record[key],
    }));

export const AdminDashboardView = ({
  summary,
  isLoading,
  isFirstLoad,
  error,
  timeWindow,
  onTimeWindowChange,
}: AdminDashboardViewProps) => {
  const statusRows = useMemo(
    () =>
      createRowsFromOrder(summary?.tickets.open_now.by_status ?? {}, [
        'OPEN',
        'ASSIGNED',
        'IN_PROGRESS',
        'AWAITING_USER',
        'RESOLVED',
      ]),
    [summary?.tickets.open_now.by_status]
  );
  const openPriorityRows = useMemo(
    () =>
      createRowsFromOrder(summary?.tickets.open_now.by_priority ?? {}, ['P1', 'P2', 'P3', 'P4']),
    [summary?.tickets.open_now.by_priority]
  );
  const createdPriorityRows = useMemo(
    () =>
      createRowsFromOrder(summary?.tickets.created_in_window.by_priority ?? {}, [
        'P1',
        'P2',
        'P3',
        'P4',
      ]),
    [summary?.tickets.created_in_window.by_priority]
  );

  const selectedOption =
    TIME_WINDOW_OPTIONS.find(option => option.value === timeWindow) ?? TIME_WINDOW_OPTIONS[0];
  const breachedResponse = summary?.sla.breached_open_now.response ?? 0;
  const breachedResolution = summary?.sla.breached_open_now.resolution ?? 0;
  const breachedTotal = summary ? breachedResponse + breachedResolution : 0;
  const lastUpdatedTime = summary
    ? new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: summary.timezone,
      }).format(new Date(summary.generated_at))
    : '';

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard__header">
        <div>
          <p className="admin-dashboard__eyebrow">IT Admin</p>
          <h1>Dashboard</h1>
          <p className="admin-dashboard__subtitle">System health overview.</p>
        </div>
        <div className="admin-dashboard__range">
          <span className="admin-dashboard__range-label">Time range</span>
          <Dropdown
            id="admin-dashboard-window"
            titleText="Time range"
            label="Time range"
            hideLabel
            items={TIME_WINDOW_OPTIONS}
            selectedItem={selectedOption}
            itemToString={item => (item ? item.label : '')}
            onChange={({ selectedItem }) => {
              if (selectedItem?.value) {
                onTimeWindowChange(selectedItem.value);
              }
            }}
          />
        </div>
      </div>

      {error ? (
        <InlineNotification
          kind="error"
          title="Unable to load dashboard"
          subtitle={error}
          lowContrast
        />
      ) : null}

      <div className="admin-dashboard__tiles">
        {isFirstLoad ? (
          Array.from({ length: 7 }).map((_, index) => (
            <Tile key={`skeleton-${index}`} className="admin-dashboard__tile">
              <SkeletonText width="60%" />
              <SkeletonText width="30%" />
            </Tile>
          ))
        ) : (
          <>
            <Tile className="admin-dashboard__tile admin-dashboard__tile--neutral">
              <div className="admin-dashboard__tile-header">
                <div className="admin-dashboard__tile-title">
                  <Ticket size={20} />
                  <span className="admin-dashboard__tile-label">Tickets created</span>
                </div>
              </div>
              <div className="admin-dashboard__tile-value">
                {summary?.tickets.created_in_window.total ?? 0}
              </div>
              <div className="admin-dashboard__tile-meta">{selectedOption.label}</div>
            </Tile>
            <Tile className="admin-dashboard__tile admin-dashboard__tile--open">
              <div className="admin-dashboard__tile-header">
                <div className="admin-dashboard__tile-title">
                  <Time size={20} />
                  <span className="admin-dashboard__tile-label">Open tickets</span>
                </div>
              </div>
              <div className="admin-dashboard__tile-value">
                {summary?.tickets.open_now.total ?? 0}
              </div>
              <div className="admin-dashboard__tile-meta">Includes resolved until closed</div>
            </Tile>
            <Tile className="admin-dashboard__tile admin-dashboard__tile--breached">
              <div className="admin-dashboard__tile-header">
                <div className="admin-dashboard__tile-title">
                  <WarningAltFilled size={20} data-testid="kpi-icon-breached" />
                  <span className="admin-dashboard__tile-label">Breached SLAs</span>
                </div>
                <Tag size="sm" type="red">
                  Warning
                </Tag>
              </div>
              <div className="admin-dashboard__tile-value">{breachedTotal}</div>
              <div className="admin-dashboard__tile-meta admin-dashboard__tile-meta--stacked">
                <span>Response: {breachedResponse}</span>
                <span>Resolution: {breachedResolution}</span>
              </div>
            </Tile>
            <Tile className="admin-dashboard__tile admin-dashboard__tile--p1">
              <div className="admin-dashboard__tile-header">
                <div className="admin-dashboard__tile-title">
                  <Flag size={20} data-testid="kpi-icon-p1" />
                  <span className="admin-dashboard__tile-label">P1 tickets open</span>
                </div>
                <Tag size="sm" type="magenta">
                  P1
                </Tag>
              </div>
              <div className="admin-dashboard__tile-value">
                {summary?.tickets.open_now.by_priority.P1 ?? 0}
              </div>
              <div className="admin-dashboard__tile-meta">Includes resolved until closed</div>
            </Tile>
            <Tile className="admin-dashboard__tile admin-dashboard__tile--neutral">
              <div className="admin-dashboard__tile-header">
                <div className="admin-dashboard__tile-title">
                  <FaceSatisfied size={20} />
                  <span className="admin-dashboard__tile-label">CSAT avg</span>
                </div>
              </div>
              <div className="admin-dashboard__tile-value">
                {summary?.satisfaction.avg_rating?.toFixed(1) ?? '—'}
              </div>
              <div className="admin-dashboard__tile-meta">
                {summary?.satisfaction.responses ?? 0} responses
              </div>
            </Tile>
            <Tile className="admin-dashboard__tile admin-dashboard__tile--neutral">
              <div className="admin-dashboard__tile-header">
                <div className="admin-dashboard__tile-title">
                  <Laptop size={20} />
                  <span className="admin-dashboard__tile-label">Assets assigned</span>
                </div>
              </div>
              <div className="admin-dashboard__tile-value">
                {summary?.assets.assigned ?? 0}/{summary?.assets.total ?? 0}
              </div>
            </Tile>
            <Tile className="admin-dashboard__tile admin-dashboard__tile--neutral">
              <div className="admin-dashboard__tile-header">
                <div className="admin-dashboard__tile-title">
                  <Book size={20} />
                  <span className="admin-dashboard__tile-label">KB published</span>
                </div>
              </div>
              <div className="admin-dashboard__tile-value">
                {summary?.kb.published ?? 0}/{summary?.kb.total ?? 0}
              </div>
            </Tile>
          </>
        )}
      </div>

      <div className="admin-dashboard__tables">
        {isLoading && isFirstLoad ? (
          <>
            <DataTableSkeleton columnCount={2} rowCount={5} />
            <DataTableSkeleton columnCount={2} rowCount={5} />
            <DataTableSkeleton columnCount={2} rowCount={5} />
          </>
        ) : (
          <>
            <section className="admin-dashboard__section">
              <div className="admin-dashboard__section-heading">
                <h2>Tickets created ({selectedOption.label})</h2>
              </div>
              <Grid fullWidth className="admin-dashboard__table-grid">
                <Column lg={16} md={8} sm={4}>
                  <DataTable
                    title="By priority"
                    columns={[
                      { key: 'label', header: 'Priority' },
                      { key: 'value', header: 'Count' },
                    ]}
                    rows={createdPriorityRows}
                  />
                </Column>
              </Grid>
            </section>
            <section className="admin-dashboard__section">
              <div className="admin-dashboard__section-heading">
                <h2>Current backlog</h2>
              </div>
              <Grid fullWidth className="admin-dashboard__table-grid">
                <Column lg={8} md={4} sm={4}>
                  <DataTable
                    title="By status"
                    columns={[
                      { key: 'label', header: 'Status' },
                      { key: 'value', header: 'Count' },
                    ]}
                    rows={statusRows}
                  />
                </Column>
                <Column lg={8} md={4} sm={4}>
                  <DataTable
                    title="By priority"
                    columns={[
                      { key: 'label', header: 'Priority' },
                      { key: 'value', header: 'Count' },
                    ]}
                    rows={openPriorityRows}
                  />
                </Column>
              </Grid>
            </section>
          </>
        )}
      </div>

      {summary ? (
        <div className="admin-dashboard__footer">
          <Information size={16} />
          <span>
            Last updated {lastUpdatedTime} • {summary.timezone}
          </span>
        </div>
      ) : null}
    </div>
  );
};
