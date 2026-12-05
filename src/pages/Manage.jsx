import { useState } from 'react';
import CategoriesPanel from './manage/CategoriesPanel.jsx';
import LocationsPanel from './manage/LocationsPanel.jsx';
import SpecialtiesPanel from './manage/SpecialtiesPanel.jsx';
import UsersPanel from './manage/UsersPanel.jsx';

const TABS = [
  { key: 'categories', label: 'Categories', Panel: CategoriesPanel },
  { key: 'locations', label: 'Locations', Panel: LocationsPanel },
  { key: 'users', label: 'Users', Panel: UsersPanel },
  { key: 'specialties', label: 'Staff specialties', Panel: SpecialtiesPanel },
];

/** Admin-only page for managing the reference data of the system. */
export default function Manage() {
  const [active, setActive] = useState('categories');
  const { Panel } = TABS.find((tab) => tab.key === active);

  return (
    <section>
      <h1>Manage</h1>
      <p className="subtitle">Categories, locations, users and the skills of maintenance staff.</p>

      <div className="tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            aria-selected={tab.key === active}
            className={tab.key === active ? 'tab active' : 'tab'}
            onClick={() => setActive(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Panel />
    </section>
  );
}
