import './Showcase.css';
import { Button } from '@/design-system';
import { Add } from '@carbon/icons-react';
import { InlineNotification, Tag, TextInput, Tile } from '@carbon/react';

export const Showcase = () => (
  <main className="showcase-shell">
    <Tile className="showcase-card">
      <header className="showcase-header">
        <Tag type="blue">Carbon Ready</Tag>
        <h1 className="showcase-title">DeskPulse UI Kit</h1>
        <p className="showcase-subtitle">
          Carbon styles and components are wired into the app shell.
        </p>
      </header>

      <section className="showcase-form">
        <TextInput id="sample-email" labelText="Requester email" placeholder="name@company.com" />
        <TextInput
          id="sample-subject"
          labelText="Ticket subject"
          placeholder="VPN access for new hire"
        />
      </section>

      <InlineNotification
        kind="info"
        lowContrast
        title="SLA defaults loaded"
        subtitle="Response in 2 hours, resolution in 24 hours."
      />

      <section className="showcase-actions">
        <Button kind="primary" renderIcon={Add}>
          Create ticket
        </Button>
        <Button kind="tertiary">View knowledge base</Button>
      </section>
    </Tile>
  </main>
);
