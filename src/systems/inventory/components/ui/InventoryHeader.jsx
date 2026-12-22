import { ModuleIcon } from '../../../../layout/PortalIcons';

export default function InventoryHeader({ title, description, children }) {
  return (
    <header className="dk-panel snacks-heading">
      <ModuleIcon id="inventory" size={40} />
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </header>
  );
}
