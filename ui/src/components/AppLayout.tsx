import { useState, type ReactNode } from "react";

type SidebarItem = {
  id: string;
  label: string;
  count?: number;
  active?: boolean;
  onClick?: () => void;
};

type AppLayoutProps = {
  header: ReactNode;
  children: ReactNode;
  sidebarTitle: string;
  sidebarSubtitle: string;
  sidebarItems: SidebarItem[];
  sidebarFooterHref?: string;
};

export function AppLayout({
  header,
  children,
  sidebarTitle,
  sidebarSubtitle,
  sidebarItems,
  sidebarFooterHref,
}: AppLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const layoutClassName = collapsed ? "app-layout app-layout--collapsed" : "app-layout";
  const sidebarClassName = collapsed ? "app-sidebar app-sidebar--collapsed" : "app-sidebar";

  return (
    <div className={layoutClassName}>
      <aside className={sidebarClassName}>
        <div className="app-sidebar__top">
          <button
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="app-sidebar__toggle"
            type="button"
            onClick={() => setCollapsed((current) => !current)}
          >
            {collapsed ? "»" : "«"}
          </button>
          <div className="app-sidebar__brand">
            <div className="app-sidebar__logo">N</div>
            {!collapsed ? (
              <div className="app-sidebar__brand-copy">
                <p className="app-sidebar__title">{sidebarTitle}</p>
                <p className="app-sidebar__subtitle">{sidebarSubtitle}</p>
              </div>
            ) : null}
          </div>
        </div>

        <nav className="app-sidebar__nav">
          {!collapsed ? <p className="app-sidebar__section">Views</p> : null}
          {sidebarItems.map((item) => {
            const itemClassName = item.active
              ? "app-sidebar__item app-sidebar__item--active"
              : "app-sidebar__item";

            return (
              <button
                className={itemClassName}
                key={item.id}
                type="button"
                onClick={item.onClick}
              >
                <span className="app-sidebar__item-label">{item.label}</span>
                {!collapsed && typeof item.count === "number" ? (
                  <span className="app-sidebar__item-count">{item.count}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {!collapsed && sidebarFooterHref ? (
          <div className="app-sidebar__footer">
            <a className="app-sidebar__link" href={sidebarFooterHref} rel="noreferrer" target="_blank">
              Open in Notion
            </a>
          </div>
        ) : null}
      </aside>

      <div className="app-page">
        <div className="app-page__inner">
          {header}
          {children}
        </div>
      </div>
    </div>
  );
}
