import cv from "virtual:cv-content";
import type { Contact, CvItem, CvSection } from "../lib/parse-cv";

function RichText({ html }: { html: string }) {
  return <div className="rich-text" dangerouslySetInnerHTML={{ __html: html }} />;
}

function Entry({ item }: { item: CvItem }) {
  return (
    <article className="entry">
      <h2 dangerouslySetInnerHTML={{ __html: item.titleHtml }} />
      <RichText html={item.html} />
    </article>
  );
}

function Section({ section, className = "" }: { section: CvSection; className?: string }) {
  return (
    <section className={`cv-section ${className}`}>
      <h1>{section.title}</h1>
      <div className="section-items">
        {section.items.map((item, index) => (
          <Entry key={`${item.title}-${index}`} item={item} />
        ))}
      </div>
    </section>
  );
}

function Identity() {
  return (
    <header className="identity">
      <div className="identity-name">{cv.identity.name}</div>
      <div className="identity-headline">
        {cv.identity.headline.map((line: string) => (
          <span key={line}>{line}</span>
        ))}
      </div>
      <nav aria-label="Contact details">
        {cv.identity.contacts.map((contact: Contact, index: number) => {
          const content = <span>{contact.label}</span>;
          return contact.href ? (
            <a href={contact.href} key={`${contact.label}-${index}`}>
              {content}
            </a>
          ) : (
            <div key={`${contact.label}-${index}`}>{content}</div>
          );
        })}
      </nav>
    </header>
  );
}

export default function App() {
  return (
    <main className="cv-page">
      <Identity />
      <aside className="profile">
        <RichText html={cv.profileHtml} />
      </aside>
      <div className="left-sections">
        <Section section={cv.educations} />
        <Section section={cv.skills} />
      </div>
      <Section section={cv.experiences} className="experiences" />
      <img className="portrait" src={cv.identity.portrait} alt="" />
    </main>
  );
}
