// Inline file preview. PDFs render in an iframe from the signed URL; other
// formats (e.g. .docx, which browsers can't render) fall back to a prompt.
export function SubmissionViewer({
  url,
  fileName,
  height = 300,
}: {
  url?: string;
  fileName: string;
  height?: number;
}) {
  const isPdf = fileName.toLowerCase().endsWith(".pdf");

  if (url && isPdf) {
    return (
      <iframe
        src={url}
        title={fileName}
        className="w-full rounded-wf-sm border border-wf-border"
        style={{ height }}
      />
    );
  }

  return (
    <div className="placeholder" style={{ height }}>
      <span className="mono text-wf-sm text-wf-text3">
        {url ? "Preview not available — download to view" : "File unavailable"}
      </span>
    </div>
  );
}
