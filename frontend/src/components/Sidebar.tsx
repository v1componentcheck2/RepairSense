import type { IconType } from "react-icons";
import {
  LuHistory,
  LuLayoutGrid,
  LuLoader,
} from "react-icons/lu";
import { Link } from "react-router-dom";
import logo from "../assets/RepairSenseLogo_RemovedBackground.png";
import type { NavFilter } from "../types/request";
import "./Sidebar.css";

type Counts = {
  all: number;
  pending: number;
  progress: number;
  resolved: number;
};

type SidebarProps = {
  activeFilter: NavFilter;
  counts: Counts;
  onFilterChange: (filter: NavFilter) => void;
};

type NavItem = {
  filter: NavFilter;
  label: string;
  icon: IconType;
  count?: number;
};

function Sidebar({ activeFilter, counts, onFilterChange }: SidebarProps) {
  const items: NavItem[] = [
    { filter: "all", label: "All Requests", icon: LuLayoutGrid, count: counts.all },
    { filter: "ticket-progress", label: "Ticket Progress", icon: LuLoader, count: counts.all },
    { filter: "history", label: "Ticket History", icon: LuHistory },
  ];

  return (
    <aside className="sidebar">
      <Link to="/" className="brand" aria-label="Back to RepairSense home page">
        <div className="brand-icon">
          <img src={logo} alt="" width={36} height={36} />
        </div>
        <div className="brand-text">
          <strong>
            Repair<span>Sense</span>
          </strong>
          <small>Campus Maintenance System</small>
        </div>
      </Link>

      <nav className="nav">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.filter}
              type="button"
              className={`nav-item ${activeFilter === item.filter ? "active" : ""}`}
              onClick={() => onFilterChange(item.filter)}
            >
              <span className="nav-label">
                <Icon className="nav-icon" aria-hidden="true" />
                {item.label}
              </span>
              {item.count !== undefined && <span className="count">{item.count}</span>}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export default Sidebar;