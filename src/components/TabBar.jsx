import { SunIcon, ChatIcon, NotesIcon, PipelineIcon, PeopleIcon } from './Icons.jsx';

export const demoTabs = [
  { id: 'today', label: 'Today', Icon: SunIcon },
  { id: 'chat', label: 'Chat', Icon: ChatIcon },
  { id: 'notes', label: 'Field notes', Icon: NotesIcon },
  { id: 'pipeline', label: 'Pipeline', Icon: PipelineIcon }
];

export const realTabs = [
  { id: 'today', label: 'Today', Icon: SunIcon },
  { id: 'chat', label: 'Chat', Icon: ChatIcon },
  { id: 'notes', label: 'Field notes', Icon: NotesIcon },
  { id: 'collective', label: 'Collective', Icon: PeopleIcon }
];

export default function TabBar({ tab, setTab, tabs = demoTabs }) {
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map(({ id, label, Icon }) => (
        <button
          key={id}
          className="tab"
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => setTab(id)}
        >
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  );
}
