import Sidebar from "./Sidebar";

export default function Layout({ children, className = "" }) {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className={`page ${className}`.trim()}>{children}</main>
    </div>
  );
}
