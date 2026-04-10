import { useState } from "react";

type PageHeaderProps = {
  breadcrumbs: string[];
  title: string;
  iconEmoji?: string | null;
  subtitle: string;
  shareUrl?: string;
};

export function PageHeader({
  breadcrumbs,
  title,
  iconEmoji,
  subtitle,
  shareUrl,
}: PageHeaderProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    if (!shareUrl) {
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 1200);
    } catch {
      window.open(shareUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <header className="page-header">
      <div className="page-header__top">
        <nav aria-label="Breadcrumb" className="page-header__breadcrumb">
          {breadcrumbs.map((crumb, index) => (
            <span className="page-header__crumb" key={`${crumb}-${index}`}>
              {index > 0 ? <span className="page-header__separator">/</span> : null}
              <span>{crumb}</span>
            </span>
          ))}
        </nav>
        <button className="page-header__share" type="button" onClick={handleShare}>
          {copied ? "Copied" : "Share"}
        </button>
      </div>

      <div className="page-header__title-block">
        <div className="page-header__icon">{iconEmoji ?? "📄"}</div>
        <h1 className="page-header__title">{title}</h1>
        <p className="page-header__subtitle">{subtitle}</p>
      </div>
    </header>
  );
}
