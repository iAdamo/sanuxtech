import styles from "./PageHeader.module.css";

export function PageHeader({ title, lead, children }: { title: string; lead?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className={`container ${styles.header}`}>
      <h1 className="page-title">{title}</h1>
      {lead ? <p className={`lead ${styles.lead}`}>{lead}</p> : null}
      {children}
    </header>
  );
}
