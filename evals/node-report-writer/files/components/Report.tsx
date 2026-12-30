import { marked } from 'marked';

export function Report({ report }: { report: string }) {
  return <article dangerouslySetInnerHTML={{ __html: marked.parse(report, { async: false }) }} />;
}
