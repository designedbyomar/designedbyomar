import React from 'react';
import { SERVICE_FAQ, SERVICE_GROUPS, SERVICES_INTRO } from './content/services.mjs';
import { PROJECT_FIELDS } from './content/project-inquiry.mjs';
import { CONTACT_EMAIL, BOOKING_URL } from './content/identity.mjs';
import { CASE_STUDIES } from './case-studies.js';
import { getCaseStudyCoverSrcSet, getResponsiveCaseStudyImage } from './case-study-media.mjs';
import { LAYOUT } from './constants.js';
import { InquiryController } from './inquiry-controller.jsx';
import { Button, LinkButton } from './ui/controls.jsx';
import { ContactCard } from './ui/contact-card.jsx';
import { Disclosure } from './ui/disclosure.jsx';
import { AppIcon, ArrowUpRight, ArrowRight } from './ui-icons.jsx';
import './services-page.css';

const number = index => String(index + 1).padStart(2, '0');

const WorkExample = ({ group, onEvent }) => {
  const study = CASE_STUDIES.find(entry => entry.id === group.example);
  return <LinkButton variant="portfolio" href={`/work/${study.id}/`} className="services-example"
    onClick={() => onEvent('case_study_clicked', { section: 'services', service_category: group.id, case_study_id: study.id })}>
    <img alt="" loading="lazy" decoding="async" src={getResponsiveCaseStudyImage(study.coverImage, 640)}
      srcSet={getCaseStudyCoverSrcSet(study)} sizes="(max-width: 820px) 90vw, 480px" />
    <strong>{study.title} <AppIcon icon={ArrowUpRight} /></strong>
    <span>{group.outcome}</span>
  </LinkButton>;
};

const ServicesPage = ({ onEvent }) => {
  const [selection, setSelection] = React.useState(null);
  const [emailService, setEmailService] = React.useState('');
  const contactRef = React.useRef(null);
  const pageRef = React.useRef(null);

  // Wait for the lazy route to mount before resolving shared links and history.
  React.useLayoutEffect(() => {
    const follow = () => {
      if (!/^\/services\/?$/.test(window.location.pathname)) return;
      const target = document.getElementById(window.location.hash.slice(1));
      if (target && pageRef.current?.contains(target) && target.matches('section[id], h3[id], input, textarea, button')) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: 'instant' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };
    follow();
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  const discuss = (group, item) => {
    onEvent('service_cta_clicked', { service_category: group.id, service_id: item.id, ui_location: 'services' });
    setSelection({ service: item.name, requestId: crypto.randomUUID() });
  };
  const email = `mailto:${CONTACT_EMAIL}${emailService ? `?subject=${encodeURIComponent('Project inquiry — ' + emailService)}` : ''}`;

  return <article className="services" ref={pageRef} style={{ maxWidth: LAYOUT.MAX_WIDTH }}>
    <header className="services-intro">
      <div>
        <p className="services-label">Consulting services</p>
        <h1>{SERVICES_INTRO.title}</h1>
        <p className="services-lede">{SERVICES_INTRO.description}</p>
        <div className="services-actions">
          <LinkButton href="#inquiry" onClick={() => onEvent('service_cta_clicked', { ui_location: 'services_hero' })}>Discuss a project <AppIcon icon={ArrowUpRight} /></LinkButton>
          <LinkButton href="/work" variant="secondary">Explore my work</LinkButton>
        </div>
      </div>
      <nav aria-label="Services on this page">
        {SERVICE_GROUPS.map((group, index) => <LinkButton key={group.id} variant="text" href={`#${group.id}`}
          onClick={() => onEvent('service_category_clicked', { service_category: group.id })}>
          <span className="services-label">{number(index)}</span>{group.label}<AppIcon icon={ArrowRight} />
        </LinkButton>)}
      </nav>
    </header>

    {SERVICE_GROUPS.map((group, index) => <section className="services-row" key={group.id} id={group.id} tabIndex={-1} aria-labelledby={`${group.id}-title`}>
      <div>
        <p className="services-label">{number(index)} — {group.label}</p>
        <h2 id={`${group.id}-title`}>{group.title}</h2>
      </div>
      <div className="services-items">
        {group.items.map(item => <div key={item.id}>
          <h3 tabIndex={-1} id={item.id}>{item.name}</h3>
          <p>{item.detail}</p>
          <Button className="text-link" variant="text" onClick={() => discuss(group, item)}>
            Discuss {item.name} <AppIcon icon={ArrowUpRight} size={14} /></Button>
        </div>)}
      </div>
      <WorkExample group={group} onEvent={onEvent} />
    </section>)}

    <section className="services-row">
      <div><p className="services-label">05 — Working together</p><h2>Before we start</h2></div>
      <div className="services-faq">{SERVICE_FAQ.map(([heading, answer]) =>
        <Disclosure heading={heading} headingLevel={3} key={heading}><p>{answer}</p></Disclosure>)}</div>
    </section>
    <section className="services-row" id="inquiry" ref={contactRef} tabIndex={-1} aria-labelledby="project-heading">
      <div>
        <p className="services-label">06 — Discuss a project</p>
        <h2 id="project-heading">What are you working on?</h2>
        <p>Tell me where you’re stuck and what you’d like to change. A rough outline is enough.</p>
      </div>
      <div className="services-inquiry">
        <InquiryController onServiceChange={setEmailService} source="services" fields={PROJECT_FIELDS} selectionRequest={selection} contactRef={contactRef} onEvent={onEvent} />
        <ContactCard label="Email" value={CONTACT_EMAIL} href={email} copyValue={CONTACT_EMAIL} copyTarget="email" section="services"
          eventName="contact_click_email" copyEventName="copy_email_click"
          onEvent={event => onEvent(event, { section: 'services' })} />
        <ContactCard label="Book a call" value="30 minutes" href={BOOKING_URL} section="services" eventName="contact_click_booking" onEvent={onEvent} />
      </div>
    </section>
  </article>;
};

export default ServicesPage;
